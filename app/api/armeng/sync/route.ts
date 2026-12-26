import { NextResponse } from 'next/server';
import {
  extractHayLingoSession,
  getDatabase,
  isMongoConfigured,
} from '../../../../features/armeng/lib/mongodb';
import { mergeProgressData } from '../../../../features/armeng/lib/cloud-sync';
import type { UserProgressData } from '../../../../features/armeng/lib/types';
import {
  checkHayLingoRateLimit,
  requireValidHayLingoSession,
} from '../../../../lib/haylingo/auth-server';
import { callMainDb, isMainDbConfigured } from '../../../../lib/main-db';
import { readBoundedJson, verifySameOriginMutation } from '../../../../lib/security';
import { ObjectId } from 'mongodb';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_SYNC_BYTES = 512 * 1024;

export async function POST(request: Request) {
  if (!verifySameOriginMutation(request)) {
    return NextResponse.json({ ok: false, errorAm: 'Անթույլատրելի հարցման աղբյուր։' }, { status: 403 });
  }
  if (!(await checkHayLingoRateLimit(request, 'sync', 120, 600))) {
    return NextResponse.json({ ok: false, errorAm: 'Շատ համաժամեցման հարցումներ։' }, { status: 429 });
  }

  const parsed = await readBoundedJson<Record<string, unknown>>(request, MAX_SYNC_BYTES);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, errorAm: 'Տվյալները անվավեր են կամ չափազանց մեծ։' }, { status: parsed.status });
  }

  try {
    const useMainDb = isMainDbConfigured();
    if (!useMainDb && !isMongoConfigured()) {
      return NextResponse.json({ ok: false, errorAm: 'Առցանց բազան կարգավորված չէ սերվերում։' }, { status: 503 });
    }

    const incomingProgress = parsed.data.progressData as UserProgressData | undefined;
    if (!incomingProgress || typeof incomingProgress !== 'object') {
      return NextResponse.json({ ok: false, errorAm: 'Բացակայում են պահպանվող տվյալները։' }, { status: 400 });
    }

    if (useMainDb) {
      const ctx = await requireValidHayLingoSession(request, parsed.data.token);
      if (!ctx) {
        return NextResponse.json(
          { ok: false, errorAm: 'Անվավեր կամ ժամկետանց նստաշրջան։ Խնդրում ենք կրկին մուտք գործել։' },
          { status: 401 }
        );
      }
      const now = Date.now();
      let finalProgress = incomingProgress;
      if (parsed.data.forceOverwrite !== true) {
        const existing = await callMainDb('haylingo.get_progress', { userId: ctx.user.id });
        if (existing?.progressData) {
          finalProgress = mergeProgressData(incomingProgress, existing.progressData);
        }
      }
      await callMainDb('haylingo.save_progress', {
        userId: ctx.user.id,
        email: ctx.user.email,
        progressData: finalProgress,
        updatedAt: now,
      });
      return NextResponse.json(
        {
          ok: true,
          lastSyncedAt: now,
          progressData: finalProgress,
          messageAm: 'Տվյալները հաջողությամբ պահպանվեցին հիմնական բազայում։',
        },
        { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
      );
    }

    const session = extractHayLingoSession(request, parsed.data.token);
    if (!session) {
      return NextResponse.json({ ok: false, errorAm: 'Անվավեր նստաշրջան։' }, { status: 401 });
    }
    const db = await getDatabase();
    let userObjectId: ObjectId;
    try {
      userObjectId = new ObjectId(session.userId);
    } catch {
      return NextResponse.json({ ok: false, errorAm: 'Անվավեր օգտատիրոջ ID' }, { status: 400 });
    }
    const user = await db.collection('users').findOne({ _id: userObjectId });
    if (!user) {
      return NextResponse.json({ ok: false, errorAm: 'Օգտատերը չի գտնվել։' }, { status: 404 });
    }
    const now = Date.now();
    const progressCol = db.collection('progress');
    let finalProgress = incomingProgress;
    if (parsed.data.forceOverwrite !== true) {
      const existing = await progressCol.findOne({ userId: session.userId });
      if (existing?.progressData) {
        finalProgress = mergeProgressData(incomingProgress, existing.progressData);
      }
    }
    await progressCol.updateOne(
      { userId: session.userId },
      { $set: { userId: session.userId, email: user.email, progressData: finalProgress, updatedAt: now } },
      { upsert: true }
    );
    return NextResponse.json(
      { ok: true, lastSyncedAt: now, progressData: finalProgress, messageAm: 'Տվյալները պահպանվեցին։' },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
  } catch (error) {
    console.error('[armeng/sync POST]', error);
    return NextResponse.json({ ok: false, errorAm: 'Համաժամեցման սերվերային սխալ։' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const useMainDb = isMainDbConfigured();
    if (!useMainDb && !isMongoConfigured()) {
      return NextResponse.json({ ok: false, errorAm: 'Առցանց բազան կարգավորված չէ սերվերում։' }, { status: 503 });
    }

    if (useMainDb) {
      const ctx = await requireValidHayLingoSession(request);
      if (!ctx) {
        return NextResponse.json({ ok: false, errorAm: 'Անվավեր նստաշրջան։' }, { status: 401 });
      }
      const prog = await callMainDb('haylingo.get_progress', { userId: ctx.user.id });
      return NextResponse.json(
        { ok: true, progressData: prog.progressData || null, lastSyncedAt: prog.lastSyncedAt || null },
        { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
      );
    }

    const session = extractHayLingoSession(request);
    if (!session) {
      return NextResponse.json({ ok: false, errorAm: 'Անվավեր նստաշրջան։' }, { status: 401 });
    }
    const db = await getDatabase();
    const record = await db.collection('progress').findOne({ userId: session.userId });
    return NextResponse.json(
      { ok: true, progressData: record?.progressData || null, lastSyncedAt: record?.updatedAt || null },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
  } catch (error) {
    console.error('[armeng/sync GET]', error);
    return NextResponse.json({ ok: false, errorAm: 'Տվյալների բեռնման սխալ։' }, { status: 500 });
  }
}
