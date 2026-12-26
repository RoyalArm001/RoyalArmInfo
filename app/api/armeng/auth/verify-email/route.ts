import { NextResponse } from 'next/server';
import { hashOneTimeToken } from '../../../../../features/armeng/lib/mongodb';
import {
  checkHayLingoRateLimit,
  issueHayLingoAuthToken,
  loadHayLingoProfile,
  persistHayLingoProfile,
  requireValidHayLingoSession,
} from '../../../../../lib/haylingo/auth-server';
import { callMainDb, isMainDbConfigured } from '../../../../../lib/main-db';
import { readBoundedJson, verifySameOriginMutation } from '../../../../../lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!verifySameOriginMutation(request)) {
    return NextResponse.json({ ok: false, errorAm: 'Անթույլատրելի հարցման աղբյուր։' }, { status: 403 });
  }
  if (!(await checkHayLingoRateLimit(request, 'verify', 12, 900))) {
    return NextResponse.json({ ok: false, errorAm: 'Շատ հարցումներ։ Փորձեք ավելի ուշ։' }, { status: 429 });
  }
  if (!isMainDbConfigured()) {
    return NextResponse.json({ ok: false, errorAm: 'Բազան կարգավորված չէ։' }, { status: 503 });
  }

  const parsed = await readBoundedJson<Record<string, unknown>>(request, 8192);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, errorAm: 'Անվավեր հարցում։' }, { status: parsed.status });
  }

  if (parsed.data.resend === true) {
    const ctx = await requireValidHayLingoSession(request);
    if (!ctx) {
      return NextResponse.json({ ok: false, errorAm: 'Անհրաժեշտ է մուտք գործել։' }, { status: 401 });
    }
    if (ctx.profile.emailVerified) {
      return NextResponse.json({ ok: true, alreadyVerified: true, messageAm: 'Ձեր էլ. փոստն արդեն հաստատված է։' });
    }
    const info = await issueHayLingoAuthToken({
      request,
      userId: ctx.user.id,
      email: ctx.user.email,
      tokenType: 'email_verify',
      ttlMs: 24 * 60 * 60 * 1000,
    });
    return NextResponse.json({
      ok: true,
      emailDispatched: info.emailDispatched,
      messageAm: info.emailDispatched
        ? 'Հաստատման նամակը կրկին ուղարկվեց։'
        : 'Հաստատման token-ը ստեղծվեց, բայց էլ. փոստի ուղարկման ծառայությունը (RESEND_API_KEY) դեռ միացված չէ սերվերում։',
    });
  }

  const rawToken = String(parsed.data.token || '').trim();
  if (rawToken.length < 16) {
    return NextResponse.json({ ok: false, errorAm: 'Անվավեր հաստատման կոդ։' }, { status: 400 });
  }

  try {
    const consumed = await callMainDb('haylingo.tokens.consume', {
      tokenHash: hashOneTimeToken(rawToken),
      tokenType: 'email_verify',
    });
    if (!consumed?.valid || !consumed.userId) {
      return NextResponse.json({ ok: false, errorAm: 'Հաստատման հղումն անվավեր է կամ ժամկետանց։' }, { status: 400 });
    }
    const profile = await loadHayLingoProfile(String(consumed.userId), String(consumed.email || ''));
    await persistHayLingoProfile({ ...profile, emailVerified: true });
    return NextResponse.json({ ok: true, messageAm: 'Ձեր էլ. փոստը հաջողությամբ հաստատվեց։' });
  } catch (err) {
    console.error('[armeng/auth/verify-email]', err);
    return NextResponse.json({ ok: false, errorAm: 'Հաստատումը ձախողվեց։' }, { status: 500 });
  }
}
