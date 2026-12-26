import { NextResponse } from 'next/server';
import {
  clearHayLingoCookie,
  extractHayLingoSession,
} from '../../../../../features/armeng/lib/mongodb';
import { callMainDb, isMainDbConfigured } from '../../../../../lib/main-db';
import { verifySameOriginMutation } from '../../../../../lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!verifySameOriginMutation(request)) {
    return NextResponse.json({ ok: false, errorAm: 'Անթույլատրելի հարցման աղբյուր։' }, { status: 403 });
  }
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const session = extractHayLingoSession(request, body?.token);

  if (session && isMainDbConfigured()) {
    try {
      await callMainDb('haylingo.sessions.revoke', {
        sessionId: session.sid,
        userId: Number(session.userId),
        allForUser: body?.allDevices === true,
      });
    } catch {
      // Ignore if migration 002 not yet run
    }
  }

  const res = NextResponse.json({ ok: true, messageAm: 'Դուրս եկաք հաշվից։' }, { headers: { 'Cache-Control': 'no-store' } });
  clearHayLingoCookie(res, request);
  return res;
}
