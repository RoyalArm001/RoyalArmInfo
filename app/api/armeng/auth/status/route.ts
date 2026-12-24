import { NextResponse } from 'next/server';
import { isMongoConfigured } from '../../../../../features/armeng/lib/mongodb';
import { isMainDbConfigured } from '../../../../../lib/main-db';

export const runtime = 'nodejs';

export async function GET() {
  const mainDb = isMainDbConfigured();
  const mongo = isMongoConfigured();
  return NextResponse.json({
    ok: true,
    isConfigured: mainDb || mongo,
    provider: mainDb ? 'MySQL' : 'MongoDB Atlas',
  });
}
