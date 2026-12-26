import { NextRequest, NextResponse } from 'next/server';
import { createSqliteBackupBuffer, parseSqliteBackupBuffer } from '../../../../../features/armeng/lib/sqlite-server';
import { UserProgressData } from '../../../../../features/armeng/lib/types';
import { checkMemoryRateLimit, getClientIp, readBoundedJson, verifySameOriginMutation } from '../../../../../lib/security';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_BACKUP_BYTES = 512 * 1024;

/**
 * POST /api/armeng/backup/sqlite
 * Accepts bounded JSON UserProgressData and returns a SQLite 3 binary file (.db)
 */
export async function POST(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ ok: false, errorAm: 'Անթույլատրելի հարցման աղբյուր։' }, { status: 403 });
  }
  const rl = checkMemoryRateLimit(`armeng:sqlite:export:${getClientIp(req)}`, 10, 600);
  if (!rl.allowed) {
    return NextResponse.json({ ok: false, errorAm: 'Շատ արտահանման հարցումներ։ Փորձեք ավելի ուշ։' }, { status: 429 });
  }

  const parsed = await readBoundedJson<UserProgressData>(req, MAX_BACKUP_BYTES);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, errorAm: 'Տվյալները անվավեր են կամ չափազանց մեծ։' }, { status: parsed.status });
  }

  try {
    const buffer = createSqliteBackupBuffer(parsed.data);
    const dateStr = new Date().toISOString().slice(0, 10);
    const fileName = `HayLingo_Backup_${dateStr}.db`;

    return new NextResponse(buffer as unknown as BodyInit, {
      status: 200,
      headers: {
        'Content-Type': 'application/x-sqlite3',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Content-Length': buffer.byteLength.toString(),
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    console.error('[armeng/backup/sqlite POST]', err);
    return NextResponse.json({ ok: false, errorAm: 'SQLite արտահանումը ձախողվեց։' }, { status: 500 });
  }
}

/**
 * PUT /api/armeng/backup/sqlite
 * Accepts bounded binary SQLite file (.db), validates header/integrity, and returns parsed JSON
 */
export async function PUT(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ ok: false, errorAm: 'Անթույլատրելի հարցման աղբյուր։' }, { status: 403 });
  }
  const rl = checkMemoryRateLimit(`armeng:sqlite:import:${getClientIp(req)}`, 10, 600);
  if (!rl.allowed) {
    return NextResponse.json({ ok: false, errorAm: 'Շատ ներմուծման հարցումներ։ Փորձեք ավելի ուշ։' }, { status: 429 });
  }

  const contentLen = Number(req.headers.get('content-length') || 0);
  if (Number.isFinite(contentLen) && contentLen > MAX_BACKUP_BYTES) {
    return NextResponse.json({ ok: false, errorAm: 'Ֆայլը չափազանց մեծ է (առավելագույնը 512 KB)։' }, { status: 413 });
  }

  try {
    const arrayBuffer = await req.arrayBuffer();
    if (!arrayBuffer || arrayBuffer.byteLength < 16 || arrayBuffer.byteLength > MAX_BACKUP_BYTES) {
      return NextResponse.json(
        { ok: false, errorAm: 'Ֆայլը դատարկ է, անվավեր կամ չափազանց մեծ (առավելագույնը 512 KB)։' },
        { status: 400 }
      );
    }

    const uint8 = new Uint8Array(arrayBuffer);
    const header = Buffer.from(uint8.slice(0, 15)).toString('ascii');
    if (header !== 'SQLite format 3') {
      return NextResponse.json(
        { ok: false, errorAm: 'Անվավեր SQLite 3 ֆայլի ձևաչափ։' },
        { status: 400 }
      );
    }

    const result = parseSqliteBackupBuffer(uint8);
    if (!result.ok) {
      return NextResponse.json({ ok: false, errorAm: result.errorAm || 'Ֆայլի վավերացումը ձախողվեց։' }, { status: 400 });
    }

    return NextResponse.json({ ok: true, data: result.data }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[armeng/backup/sqlite PUT]', err);
    return NextResponse.json({ ok: false, errorAm: 'SQLite ֆայլի ընթերցումը ձախողվեց։' }, { status: 500 });
  }
}
