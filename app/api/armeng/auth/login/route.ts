import { NextResponse } from 'next/server';
import { getDatabase, verifyPassword, generateSessionToken, isMongoConfigured } from '../../../../../features/armeng/lib/mongodb';
import { callMainDb, isMainDbConfigured } from '../../../../../lib/main-db';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const useMainDb = isMainDbConfigured();
    if (!useMainDb && !isMongoConfigured()) {
      return NextResponse.json(
        { ok: false, errorAm: 'Առցանց բազան կարգավորված չէ սերվերում։' },
        { status: 503 }
      );
    }

    const body = await request.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      return NextResponse.json(
        { ok: false, errorAm: 'Խնդրում ենք մուտքագրել էլ. փոստը և գաղտնաբառը։' },
        { status: 400 }
      );
    }

    if (useMainDb) {
      const found = await callMainDb('haylingo.find_user', { email });
      const user = found.user;
      if (!user || !user.salt || !user.hash || !verifyPassword(password, user.salt, user.hash)) {
        return NextResponse.json(
          { ok: false, errorAm: 'Սխալ էլ. փոստ կամ գաղտնաբառ։' },
          { status: 401 }
        );
      }
      const userId = String(user.id);
      const token = generateSessionToken(userId);
      const now = Date.now();
      await callMainDb('haylingo.login_touch', { id: userId, now });
      const prog = await callMainDb('haylingo.get_progress', { userId });
      return NextResponse.json({
        ok: true,
        user: { id: userId, email },
        token,
        progressData: prog.progressData || null,
        lastSyncedAt: prog.lastSyncedAt || null,
        messageAm: 'Մուտքը հաջողվեց։ Հիմնական բազայից տվյալները բեռնվեցին։',
      });
    }

    const db = await getDatabase();
    const usersCol = db.collection('users');

    const user = await usersCol.findOne({ email });
    if (!user || !user.salt || !user.hash) {
      return NextResponse.json(
        { ok: false, errorAm: 'Սխալ էլ. փոստ կամ գաղտնաբառ։' },
        { status: 401 }
      );
    }

    const isValid = verifyPassword(password, user.salt, user.hash);
    if (!isValid) {
      return NextResponse.json(
        { ok: false, errorAm: 'Սխալ էլ. փոստ կամ գաղտնաբառ։' },
        { status: 401 }
      );
    }

    const userId = user._id.toString();
    const token = generateSessionToken(userId);
    const now = Date.now();

    // Update last login
    await usersCol.updateOne({ _id: user._id }, { $set: { lastLoginAt: now } });

    // Fetch cloud progress
    const progressCol = db.collection('progress');
    const cloudProgressRecord = await progressCol.findOne({ userId });

    return NextResponse.json({
      ok: true,
      user: {
        id: userId,
        email,
      },
      token,
      progressData: cloudProgressRecord?.progressData || null,
      lastSyncedAt: cloudProgressRecord?.updatedAt || null,
      messageAm: 'Մուտքը հաջողվեց։ Առցանց բազայից տվյալները բեռնվեցին։',
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      {
        ok: false,
        errorAm: `Մուտքի սխալ: ${error instanceof Error ? error.message : 'Սերվերային անհայտ սխալ'}`,
      },
      { status: 500 }
    );
  }
}

