import { NextResponse } from 'next/server';
import {
  checkHayLingoRateLimit,
  issueHayLingoAuthToken,
  logHayLingoSecurityEvent,
} from '../../../../../lib/haylingo/auth-server';
import { callMainDb, isMainDbConfigured } from '../../../../../lib/main-db';
import { readBoundedJson, verifySameOriginMutation } from '../../../../../lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!verifySameOriginMutation(request)) {
    return NextResponse.json({ ok: false, errorAm: 'Անթույլատրելի հարցման աղբյուր։' }, { status: 403 });
  }
  if (!(await checkHayLingoRateLimit(request, 'forgot', 5, 900))) {
    return NextResponse.json({ ok: false, errorAm: 'Շատ հարցումներ։ Փորձեք 15 րոպեից։' }, { status: 429 });
  }
  const parsed = await readBoundedJson<Record<string, unknown>>(request, 8192);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, errorAm: 'Անվավեր հարցում։' }, { status: parsed.status });
  }
  const email = String(parsed.data.email || '').trim().toLowerCase().slice(0, 191);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ ok: false, errorAm: 'Մուտքագրեք վավեր էլ. փոստի հասցե։' }, { status: 400 });
  }

  let emailServiceConfigured = Boolean(process.env.RESEND_API_KEY?.trim());
  if (isMainDbConfigured()) {
    try {
      const found = await callMainDb('haylingo.find_user', { email });
      if (found?.user?.id) {
        await issueHayLingoAuthToken({
          request,
          userId: String(found.user.id),
          email,
          tokenType: 'password_reset',
          ttlMs: 60 * 60 * 1000,
        });
        await logHayLingoSecurityEvent(request, 'haylingo.password_reset.requested', 'info', email, `emailConfigured=${emailServiceConfigured}`);
      }
    } catch {
      // Never leak account existence
    }
  }

  return NextResponse.json(
    {
      ok: true,
      emailServiceConfigured,
      messageAm: emailServiceConfigured
        ? 'Եթե այս էլ. փոստը գրանցված է, վերականգնման հղումն ուղարկվել է։'
        : 'Վերականգնման հարցումն ընդունվեց։ Ուշադրություն․ էլ. փոստի ավտոմատ ուղարկումը (RESEND_API_KEY) դեռ միացված չէ սերվերում — դիմեք ադմինիստրատորին (sysadmin.royalarm.uk) գաղտնաբառի վերականգնման համար։',
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
