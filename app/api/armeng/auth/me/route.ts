import { NextResponse } from 'next/server';
import {
  attachHayLingoCookie,
  hashPassword,
  verifyPassword,
} from '../../../../../features/armeng/lib/mongodb';
import {
  createPersistedHayLingoSession,
  persistHayLingoProfile,
  requireValidHayLingoSession,
} from '../../../../../lib/haylingo/auth-server';
import { callMainDb, isMainDbConfigured } from '../../../../../lib/main-db';
import { readBoundedJson, verifySameOriginMutation } from '../../../../../lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const ctx = await requireValidHayLingoSession(request);
  if (!ctx) {
    return NextResponse.json(
      { ok: true, authenticated: false, guest: true, user: null },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }
  let lastSyncedAt: number | null = null;
  let progressSummary: Record<string, unknown> | null = null;
  if (isMainDbConfigured()) {
    try {
      const prog = await callMainDb('haylingo.get_progress', { userId: ctx.user.id });
      lastSyncedAt = prog?.lastSyncedAt || null;
      const d = prog?.progressData as Record<string, unknown> | null;
      if (d) {
        progressSummary = {
          level: d.level || ctx.profile.targetLevel,
          completedLessons: Array.isArray(d.completedLessonIds) ? d.completedLessonIds.length : 0,
          learnedWords: Array.isArray(d.learnedWordIds) ? d.learnedWordIds.length : 0,
          streakDays: Number(d.streakDays || 0),
          totalStudyMinutes: Number(d.totalStudyMinutes || 0),
          mistakesCount: Array.isArray(d.mistakes) ? d.mistakes.length : 0,
        };
      }
    } catch {}
  }

  return NextResponse.json(
    {
      ok: true,
      authenticated: true,
      guest: false,
      user: {
        id: ctx.user.id,
        email: ctx.user.email,
        displayName: ctx.profile.displayName,
        emailVerified: ctx.profile.emailVerified,
        targetLevel: ctx.profile.targetLevel,
        preferredLang: ctx.profile.preferredLang,
        dailyGoalMinutes: ctx.profile.dailyGoalMinutes,
      },
      lastSyncedAt,
      progressSummary,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function PATCH(request: Request) {
  if (!verifySameOriginMutation(request)) {
    return NextResponse.json({ ok: false, errorAm: 'Անթույլատրելի հարցման աղբյուր։' }, { status: 403 });
  }
  const ctx = await requireValidHayLingoSession(request);
  if (!ctx) {
    return NextResponse.json({ ok: false, errorAm: 'Անհրաժեշտ է մուտք գործել։' }, { status: 401 });
  }
  const parsed = await readBoundedJson<Record<string, unknown>>(request, 32 * 1024);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, errorAm: 'Անվավեր հարցում։' }, { status: parsed.status });
  }

  const data = parsed.data;
  if (typeof data.newPassword === 'string' && data.newPassword.length > 0) {
    const currentPassword = String(data.currentPassword || '');
    const newPassword = String(data.newPassword);
    if (newPassword.length < 8 || newPassword.length > 128) {
      return NextResponse.json({ ok: false, errorAm: 'Նոր գաղտնաբառը պետք է լինի 8–128 նիշ։' }, { status: 400 });
    }
    const found = await callMainDb('haylingo.find_user', { email: ctx.user.email });
    const row = found?.user as { salt?: string; hash?: string } | null;
    if (!row || !verifyPassword(currentPassword, String(row.salt || ''), String(row.hash || ''))) {
      return NextResponse.json({ ok: false, errorAm: 'Ընթացիկ գաղտնաբառը սխալ է։' }, { status: 401 });
    }
    const next = hashPassword(newPassword);
    await callMainDb('haylingo.update_password', { userId: Number(ctx.user.id), salt: next.salt, hash: next.hash });
    // Session rotation after password change
    const { token } = await createPersistedHayLingoSession(request, ctx.user.id);
    const res = NextResponse.json(
      { ok: true, token, messageAm: 'Գաղտնաբառը թարմացվեց և բոլոր հին սեսիաները փակվեցին։' },
      { headers: { 'Cache-Control': 'no-store' } }
    );
    attachHayLingoCookie(res, request, token);
    return res;
  }

  const nextProfile = {
    ...ctx.profile,
    displayName: typeof data.displayName === 'string' ? data.displayName.trim().slice(0, 100) || ctx.profile.displayName : ctx.profile.displayName,
    targetLevel: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(String(data.targetLevel || '')) ? String(data.targetLevel) : ctx.profile.targetLevel,
    preferredLang: ['hy', 'en', 'ru'].includes(String(data.preferredLang || '')) ? String(data.preferredLang) : ctx.profile.preferredLang,
    dailyGoalMinutes:
      typeof data.dailyGoalMinutes === 'number' && Number.isFinite(data.dailyGoalMinutes)
        ? Math.max(5, Math.min(240, Math.round(data.dailyGoalMinutes)))
        : ctx.profile.dailyGoalMinutes,
  };
  await persistHayLingoProfile(nextProfile);

  return NextResponse.json(
    { ok: true, user: nextProfile, messageAm: 'Կարգավորումները պահպանվեցին։' },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
