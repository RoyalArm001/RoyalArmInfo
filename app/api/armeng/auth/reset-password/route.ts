import { NextResponse } from 'next/server';
import { hashOneTimeToken, hashPassword } from '../../../../../features/armeng/lib/mongodb';
import { checkHayLingoRateLimit, logHayLingoSecurityEvent } from '../../../../../lib/haylingo/auth-server';
import { callMainDb, isMainDbConfigured } from '../../../../../lib/main-db';
import { readBoundedJson, verifySameOriginMutation } from '../../../../../lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!verifySameOriginMutation(request)) {
    return NextResponse.json({ ok: false, errorAm: 'Անթույլատրելի հարցման աղբյուր։' }, { status: 403 });
  }
  if (!(await checkHayLingoRateLimit(request, 'reset', 8, 900))) {
    return NextResponse.json({ ok: false, errorAm: 'Շատ փորձեր։ Փորձեք ավելի ուշ։' }, { status: 429 });
  }
  if (!isMainDbConfigured()) {
    return NextResponse.json({ ok: false, errorAm: 'Բազան կարգավորված չէ։' }, { status: 503 });
  }
  const parsed = await readBoundedJson<Record<string, unknown>>(request, 8192);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, errorAm: 'Անվավեր հարցում։' }, { status: parsed.status });
  }
  const rawToken = String(parsed.data.token || '').trim();
  const newPassword = String(parsed.data.password || '');
  if (rawToken.length < 16 || newPassword.length < 8 || newPassword.length > 128) {
    return NextResponse.json({ ok: false, errorAm: 'Անվավեր token կամ գաղտնաբառ (8–128 նիշ)։' }, { status: 400 });
  }

  try {
    const consumed = await callMainDb('haylingo.tokens.consume', {
      tokenHash: hashOneTimeToken(rawToken),
      tokenType: 'password_reset',
    });
    if (!consumed?.valid || !consumed.userId) {
      return NextResponse.json({ ok: false, errorAm: 'Վերականգնման հղումն անվավեր է կամ ժամկետանց։' }, { status: 400 });
    }
    const { salt, hash } = hashPassword(newPassword);
    await callMainDb('haylingo.update_password', {
      userId: Number(consumed.userId),
      salt,
      hash,
    });
    await logHayLingoSecurityEvent(request, 'haylingo.password_reset.completed', 'info', String(consumed.email || ''), 'All sessions revoked');
    return NextResponse.json(
      { ok: true, messageAm: 'Գաղտնաբառը հաջողությամբ փոխվեց։ Այժմ կարող եք մուտք գործել նոր գաղտնաբառով։' },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('[armeng/auth/reset-password]', err);
    return NextResponse.json({ ok: false, errorAm: 'Չհաջողվեց թարմացնել գաղտնաբառը։' }, { status: 500 });
  }
}
