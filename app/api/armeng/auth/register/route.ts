import { NextResponse } from 'next/server';
import {
  attachHayLingoCookie,
  getDatabase,
  hashPassword,
  isMongoConfigured,
} from '../../../../../features/armeng/lib/mongodb';
import { isRegistrationOpen } from '../../../../../lib/ecosystem-controls';
import {
  checkHayLingoRateLimit,
  createPersistedHayLingoSession,
  issueHayLingoAuthToken,
  logHayLingoSecurityEvent,
  persistHayLingoProfile,
} from '../../../../../lib/haylingo/auth-server';
import { callMainDb, isMainDbConfigured } from '../../../../../lib/main-db';
import { readBoundedJson, verifySameOriginMutation } from '../../../../../lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!verifySameOriginMutation(request)) {
    return NextResponse.json({ ok: false, errorAm: 'Անթույլատրելի հարցման աղբյուր։' }, { status: 403 });
  }
  if (!(await checkHayLingoRateLimit(request, 'register', 8, 3600))) {
    await logHayLingoSecurityEvent(request, 'haylingo.register.rate_limited', 'medium', '', 'Registration rate limit exceeded');
    return NextResponse.json(
      { ok: false, errorAm: 'Շատ գրանցման փորձեր։ Փորձեք ավելի ուշ։' },
      { status: 429 }
    );
  }

  const parsed = await readBoundedJson<Record<string, unknown>>(request, 512 * 1024);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, errorAm: 'Անվավեր կամ չափազանց մեծ հարցում։' }, { status: parsed.status });
  }

  try {
    const useMainDb = isMainDbConfigured();
    if (!useMainDb && !isMongoConfigured()) {
      return NextResponse.json(
        { ok: false, errorAm: 'Առցանց բազան կարգավորված չէ սերվերում։' },
        { status: 503 }
      );
    }

    if (!(await isRegistrationOpen('haylingo'))) {
      return NextResponse.json(
        { ok: false, errorAm: 'Նոր գրանցումները ժամանակավորապես փակ են ադմինիստրատորի կողմից։' },
        { status: 403 }
      );
    }

    const email = String(parsed.data.email || '').trim().toLowerCase().slice(0, 191);
    const password = String(parsed.data.password || '');
    const displayName = String(parsed.data.displayName || email.split('@')[0] || 'Learner').trim().slice(0, 100);
    const targetLevel = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(String(parsed.data.targetLevel || ''))
      ? String(parsed.data.targetLevel)
      : 'A1';
    const initialProgress = parsed.data.progressData;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return NextResponse.json(
        { ok: false, errorAm: 'Խնդրում ենք մուտքագրել վավեր էլ. փոստի հասցե։' },
        { status: 400 }
      );
    }

    if (!password || password.length < 8 || password.length > 128) {
      return NextResponse.json(
        { ok: false, errorAm: 'Գաղտնաբառը պետք է լինի 8-ից 128 նիշ։' },
        { status: 400 }
      );
    }

    if (useMainDb) {
      const existingRes = await callMainDb('haylingo.find_user', { email });
      if (existingRes.user) {
        return NextResponse.json(
          { ok: false, errorAm: 'Այս էլ. հասցեով օգտատեր արդեն գոյություն ունի։ Խնդրում ենք մուտք գործել։' },
          { status: 409 }
        );
      }
      const { salt, hash } = hashPassword(password);
      const now = Date.now();
      const created = await callMainDb('haylingo.create_user', { email, salt, hash, now });
      const userId = String(created.id);

      await persistHayLingoProfile({
        userId,
        email,
        displayName,
        emailVerified: false,
        suspended: false,
        failedLoginAttempts: 0,
        lockedUntil: null,
        targetLevel,
        preferredLang: 'hy',
        dailyGoalMinutes: 15,
      });

      const { token } = await createPersistedHayLingoSession(request, userId);

      // Securely migrate Guest Mode local progress into the newly registered account
      let guestProgressMigrated = false;
      if (initialProgress && typeof initialProgress === 'object') {
        await callMainDb('haylingo.save_progress', {
          userId,
          email,
          progressData: initialProgress,
          updatedAt: now,
        });
        guestProgressMigrated = true;
      }

      const verifyInfo = await issueHayLingoAuthToken({
        request,
        userId,
        email,
        tokenType: 'email_verify',
        ttlMs: 24 * 60 * 60 * 1000,
      });

      await logHayLingoSecurityEvent(request, 'haylingo.register.success', 'info', email, `migratedGuest=${guestProgressMigrated}`);

      const res = NextResponse.json(
        {
          ok: true,
          user: { id: userId, email, displayName, emailVerified: false, targetLevel },
          token,
          guestProgressMigrated,
          emailVerificationSent: verifyInfo.emailDispatched,
          messageAm: guestProgressMigrated
            ? 'Գրանցումը հաջողվեց և ձեր Guest առաջընթացը անվտանգ տեղափոխվեց հաշիվ։'
            : 'Գրանցումը հաջողությամբ ավարտվեց։ Ձեր առաջընթացը միացված է հիմնական բազային։',
        },
        { status: 201, headers: { 'Cache-Control': 'no-store' } }
      );
      attachHayLingoCookie(res, request, token);
      return res;
    }

    const db = await getDatabase();
    const usersCol = db.collection('users');
    const existing = await usersCol.findOne({ email });
    if (existing) {
      return NextResponse.json(
        { ok: false, errorAm: 'Այս էլ. հասցեով օգտատեր արդեն գոյություն ունի։ Խնդրում ենք մուտք գործել։' },
        { status: 409 }
      );
    }

    const { salt, hash } = hashPassword(password);
    const now = Date.now();
    const insertRes = await usersCol.insertOne({ email, displayName, salt, hash, createdAt: now, lastLoginAt: now });
    const userId = insertRes.insertedId.toString();
    const { token } = await createPersistedHayLingoSession(request, userId);

    if (initialProgress && typeof initialProgress === 'object') {
      await db.collection('progress').updateOne(
        { userId },
        { $set: { userId, email, progressData: initialProgress, updatedAt: now } },
        { upsert: true }
      );
    }

    const res = NextResponse.json(
      {
        ok: true,
        user: { id: userId, email, displayName, emailVerified: false, targetLevel },
        token,
        messageAm: 'Գրանցումը հաջողությամբ ավարտվեց։',
      },
      { status: 201, headers: { 'Cache-Control': 'no-store' } }
    );
    attachHayLingoCookie(res, request, token);
    return res;
  } catch (error) {
    console.error('[armeng/auth/register]', error);
    return NextResponse.json({ ok: false, errorAm: 'Գրանցման սերվերային սխալ։ Փորձեք կրկին։' }, { status: 500 });
  }
}
