import { NextResponse } from 'next/server';
import { getDatabase, hashPassword, generateSessionToken, isMongoConfigured } from '../../../../../features/armeng/lib/mongodb';
import { isRegistrationOpen } from '../../../../../lib/ecosystem-controls';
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

    if (!(await isRegistrationOpen('haylingo'))) {
      return NextResponse.json(
        { ok: false, errorAm: 'Նոր գրանցումները ժամանակավորապես փակ են ադմինիստրատորի կողմից։' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const initialProgress = body.progressData;

    // Validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return NextResponse.json(
        { ok: false, errorAm: 'Խնդրում ենք մուտքագրել վավեր էլ. փոստի հասցե։' },
        { status: 400 }
      );
    }

    if (!password || password.length < 6) {
      return NextResponse.json(
        { ok: false, errorAm: 'Գաղտնաբառը պետք է պարունակի առնվազն 6 նիշ։' },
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
      const token = generateSessionToken(userId);
      if (initialProgress && typeof initialProgress === 'object') {
        await callMainDb('haylingo.save_progress', {
          userId,
          email,
          progressData: initialProgress,
          updatedAt: now,
        });
      }
      return NextResponse.json({
        ok: true,
        user: { id: userId, email },
        token,
        messageAm: 'Գրանցումը հաջողությամբ ավարտվեց։ Ձեր առաջընթացը միացված է հիմնական բազային։',
      });
    }

    const db = await getDatabase();
    const usersCol = db.collection('users');

    // Check existing
    const existing = await usersCol.findOne({ email });
    if (existing) {
      return NextResponse.json(
        { ok: false, errorAm: 'Այս էլ. հասցեով օգտատեր արդեն գոյություն ունի։ Խնդրում ենք մուտք գործել։' },
        { status: 409 }
      );
    }

    // Hash password
    const { salt, hash } = hashPassword(password);
    const now = Date.now();
    const insertRes = await usersCol.insertOne({
      email,
      salt,
      hash,
      createdAt: now,
      lastLoginAt: now,
    });

    const userId = insertRes.insertedId.toString();
    const token = generateSessionToken(userId);

    // Save initial progress if provided
    if (initialProgress && typeof initialProgress === 'object') {
      const progressCol = db.collection('progress');
      await progressCol.updateOne(
        { userId },
        {
          $set: {
            userId,
            email,
            progressData: initialProgress,
            updatedAt: now,
          },
        },
        { upsert: true }
      );
    }

    return NextResponse.json({
      ok: true,
      user: {
        id: userId,
        email,
      },
      token,
      messageAm: 'Գրանցումը հաջողությամբ ավարտվեց։ Ձեր առաջընթացը միացված է առցանց բազային։',
    });
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      {
        ok: false,
        errorAm: `Գրանցման սխալ: ${error instanceof Error ? error.message : 'Սերվերային անհայտ սխալ'}`,
      },
      { status: 500 }
    );
  }
}

