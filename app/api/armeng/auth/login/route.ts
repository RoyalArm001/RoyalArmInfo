import { NextResponse } from 'next/server';
import {
  attachHayLingoCookie,
  getDatabase,
  isMongoConfigured,
  verifyPassword,
} from '../../../../../features/armeng/lib/mongodb';
import {
  checkHayLingoRateLimit,
  checkMemoryAccountLockout,
  clearMemoryLoginFailure,
  createPersistedHayLingoSession,
  loadHayLingoProfile,
  logHayLingoSecurityEvent,
  persistHayLingoProfile,
  recordMemoryLoginFailure,
} from '../../../../../lib/haylingo/auth-server';
import { callMainDb, isMainDbConfigured } from '../../../../../lib/main-db';
import { readBoundedJson, verifySameOriginMutation } from '../../../../../lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!verifySameOriginMutation(request)) {
    return NextResponse.json({ ok: false, errorAm: 'Անթույլատրելի հարցման աղբյուր։' }, { status: 403 });
  }
  if (!(await checkHayLingoRateLimit(request, 'login', 20, 900))) {
    await logHayLingoSecurityEvent(request, 'haylingo.login.rate_limited', 'medium', '', 'IP rate limit exceeded');
    return NextResponse.json(
      { ok: false, errorAm: 'Շատ մուտքի փորձեր։ Խնդրում ենք սպասել 15 րոպե։' },
      { status: 429 }
    );
  }

  const parsed = await readBoundedJson<Record<string, unknown>>(request, 32 * 1024);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, errorAm: 'Անվավեր հարցում։' }, { status: parsed.status });
  }

  try {
    const useMainDb = isMainDbConfigured();
    if (!useMainDb && !isMongoConfigured()) {
      return NextResponse.json(
        { ok: false, errorAm: 'Առցանց բազան կարգավորված չէ սերվերում։' },
        { status: 503 }
      );
    }

    const email = String(parsed.data.email || '').trim().toLowerCase().slice(0, 191);
    const password = String(parsed.data.password || '');

    if (!email || !password || password.length > 128) {
      return NextResponse.json(
        { ok: false, errorAm: 'Խնդրում ենք մուտքագրել էլ. փոստը և գաղտնաբառը։' },
        { status: 400 }
      );
    }

    const memLock = checkMemoryAccountLockout(email);
    if (memLock.locked) {
      return NextResponse.json(
        {
          ok: false,
          errorAm: `Հաշիվը ժամանակավորապես արգելափակված է շատ անհաջող փորձերի պատճառով։ Փորձեք ${Math.ceil(memLock.retryAfterSec / 60)} րոպեից։`,
        },
        { status: 429 }
      );
    }

    if (useMainDb) {
      const found = await callMainDb('haylingo.find_user', { email });
      const user = found.user as { id?: string | number; salt?: string; hash?: string } | null;
      if (!user || !user.salt || !user.hash) {
        recordMemoryLoginFailure(email);
        await logHayLingoSecurityEvent(request, 'haylingo.login.failed', 'low', email, 'Unknown account');
        return NextResponse.json({ ok: false, errorAm: 'Սխալ էլ. փոստ կամ գաղտնաբառ։' }, { status: 401 });
      }

      const userId = String(user.id);
      const profile = await loadHayLingoProfile(userId, email);
      if (profile.suspended) {
        await logHayLingoSecurityEvent(request, 'haylingo.login.suspended', 'medium', email, 'Suspended account attempt');
        return NextResponse.json(
          { ok: false, errorAm: 'Ձեր հաշիվը ժամանակավորապես կասեցված է ադմինիստրատորի կողմից։' },
          { status: 403 }
        );
      }
      if (profile.lockedUntil && profile.lockedUntil > Date.now()) {
        const mins = Math.max(1, Math.ceil((profile.lockedUntil - Date.now()) / 60000));
        return NextResponse.json(
          { ok: false, errorAm: `Հաշիվը ժամանակավորապես արգելափակված է։ Փորձեք ${mins} րոպեից։` },
          { status: 429 }
        );
      }

      if (!verifyPassword(password, user.salt, user.hash)) {
        const attempts = Math.max(profile.failedLoginAttempts + 1, recordMemoryLoginFailure(email));
        const lockedUntil = attempts >= 5 ? Date.now() + 15 * 60 * 1000 : null;
        await persistHayLingoProfile({ ...profile, failedLoginAttempts: attempts, lockedUntil });
        await logHayLingoSecurityEvent(request, 'haylingo.login.failed', attempts >= 5 ? 'high' : 'low', email, `attempts=${attempts}`);
        return NextResponse.json({ ok: false, errorAm: 'Սխալ էլ. փոստ կամ գաղտնաբառ։' }, { status: 401 });
      }

      clearMemoryLoginFailure(email);
      if (profile.failedLoginAttempts > 0 || profile.lockedUntil) {
        await persistHayLingoProfile({ ...profile, failedLoginAttempts: 0, lockedUntil: null });
      }

      const { token } = await createPersistedHayLingoSession(request, userId);
      const now = Date.now();
      await callMainDb('haylingo.login_touch', { id: userId, now });
      const prog = await callMainDb('haylingo.get_progress', { userId });

      const res = NextResponse.json(
        {
          ok: true,
          user: {
            id: userId,
            email,
            displayName: profile.displayName,
            emailVerified: profile.emailVerified,
            targetLevel: profile.targetLevel,
            preferredLang: profile.preferredLang,
            dailyGoalMinutes: profile.dailyGoalMinutes,
          },
          token,
          progressData: prog.progressData || null,
          lastSyncedAt: prog.lastSyncedAt || null,
          messageAm: 'Մուտքը հաջողվեց։ Հիմնական բազայից տվյալները բեռնվեցին։',
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
      attachHayLingoCookie(res, request, token);
      return res;
    }

    const db = await getDatabase();
    const usersCol = db.collection('users');
    const user = await usersCol.findOne({ email });
    if (!user || !user.salt || !user.hash || !verifyPassword(password, user.salt, user.hash)) {
      recordMemoryLoginFailure(email);
      return NextResponse.json({ ok: false, errorAm: 'Սխալ էլ. փոստ կամ գաղտնաբառ։' }, { status: 401 });
    }

    clearMemoryLoginFailure(email);
    const userId = user._id.toString();
    const { token } = await createPersistedHayLingoSession(request, userId);
    const now = Date.now();
    await usersCol.updateOne({ _id: user._id }, { $set: { lastLoginAt: now } });
    const cloudProgressRecord = await db.collection('progress').findOne({ userId });

    const res = NextResponse.json(
      {
        ok: true,
        user: { id: userId, email, displayName: email.split('@')[0], emailVerified: false },
        token,
        progressData: cloudProgressRecord?.progressData || null,
        lastSyncedAt: cloudProgressRecord?.updatedAt || null,
        messageAm: 'Մուտքը հաջողվեց։ Առցանց բազայից տվյալները բեռնվեցին։',
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
    attachHayLingoCookie(res, request, token);
    return res;
  } catch (error) {
    console.error('[armeng/auth/login]', error);
    return NextResponse.json({ ok: false, errorAm: 'Մուտքի սերվերային սխալ։ Փորձեք կրկին։' }, { status: 500 });
  }
}
