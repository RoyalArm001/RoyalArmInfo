import { MongoClient, Db } from 'mongodb';
import * as crypto from 'node:crypto';
import type { NextResponse } from 'next/server';

const uri = process.env.MONGODB_URI || '';
const dbName = process.env.MONGODB_DB || 'haylingo';

export const HAYLINGO_SESSION_COOKIE = 'haylingo_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const PBKDF2_ITERS = 10_000;
const MAX_PASSWORD_BYTES = 128;

const ephemeralSecret = crypto.randomBytes(32).toString('hex');

function deriveSessionKey(): Buffer {
  const base =
    process.env.HAYLINGO_SESSION_SECRET?.trim() ||
    process.env.ROYALARM_IT_SESSION_SECRET?.trim() ||
    process.env.MAIN_DB_API_TOKEN?.trim() ||
    ephemeralSecret;
  return crypto.createHmac('sha256', base).update('royalarm-haylingo-session-v2').digest();
}

declare global {
  // eslint-disable-next-line no-var
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

let clientPromise: Promise<MongoClient> | null = null;

export function isMongoConfigured(): boolean {
  return Boolean(uri && uri.trim().length > 0);
}

export function getMongoClientPromise(): Promise<MongoClient> {
  if (!isMongoConfigured()) {
    return Promise.reject(new Error('MONGODB_URI is not configured in environment variables.'));
  }

  if (process.env.NODE_ENV === 'development') {
    if (!global._mongoClientPromise) {
      const client = new MongoClient(uri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
      });
      global._mongoClientPromise = client.connect();
    }
    return global._mongoClientPromise;
  } else {
    if (!clientPromise) {
      const client = new MongoClient(uri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
      });
      clientPromise = client.connect();
    }
    return clientPromise;
  }
}

export async function getDatabase(): Promise<Db> {
  const client = await getMongoClientPromise();
  return client.db(dbName);
}

// Workers-safe PBKDF2-SHA512 hashing (10,000 iterations, capped password input to prevent DoS)
export function hashPassword(password: string): { salt: string; hash: string } {
  const bounded = String(password || '').slice(0, MAX_PASSWORD_BYTES);
  const salt = crypto.randomBytes(16).toString('hex');
  const digest = crypto.pbkdf2Sync(bounded, salt, PBKDF2_ITERS, 64, 'sha512').toString('hex');
  return { salt, hash: `v3:${PBKDF2_ITERS}:${digest}` };
}

export function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  if (!password || !salt || !storedHash || password.length > MAX_PASSWORD_BYTES) return false;
  let iters = PBKDF2_ITERS;
  let hex = storedHash;
  if (storedHash.startsWith('v3:')) {
    const parts = storedHash.split(':');
    const parsed = Number(parts[1]);
    if (parts.length !== 3 || !Number.isInteger(parsed) || parsed < 1_000 || parsed > 100_000) {
      return false;
    }
    iters = parsed;
    hex = parts[2];
  }
  if (!/^[a-f0-9]+$/i.test(hex) || hex.length % 2 !== 0) return false;
  try {
    const testBuf = crypto.pbkdf2Sync(password, salt, iters, 64, 'sha512');
    const storedBuf = Buffer.from(hex, 'hex');
    if (testBuf.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(testBuf, storedBuf);
  } catch {
    return false;
  }
}

export interface ParsedHayLingoSession {
  userId: string;
  sid: string;
  exp: number;
  timestamp: number;
}

/**
 * Generates an HMAC-SHA256 signed, expiring HayLingo session token (v2).
 * Format: v2.<userId>.<sid>.<exp>.<sig>
 */
export function generateSessionToken(userId: string, sid?: string): string {
  const cleanUid = String(userId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  const sessionId = sid || crypto.randomBytes(16).toString('hex');
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = `v2.${cleanUid}.${sessionId}.${exp}`;
  const sig = crypto.createHmac('sha256', deriveSessionKey()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function parseSessionToken(token: string | null | undefined): ParsedHayLingoSession | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.trim().split('.');
  if (parts.length !== 5 || parts[0] !== 'v2') return null;
  const [, userId, sid, expStr, sig] = parts;
  if (!userId || !sid || !expStr || !sig) return null;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp <= Date.now()) return null;
  const payload = `v2.${userId}.${sid}.${expStr}`;
  const expected = crypto.createHmac('sha256', deriveSessionKey()).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return { userId, sid, exp, timestamp: exp - SESSION_TTL_MS };
}

function readCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function extractHayLingoSession(request: Request, bodyToken?: unknown): ParsedHayLingoSession | null {
  const cookieToken = readCookie(request.headers.get('cookie'), HAYLINGO_SESSION_COOKIE);
  if (cookieToken) {
    const parsed = parseSessionToken(cookieToken);
    if (parsed) return parsed;
  }
  const auth = request.headers.get('authorization') || '';
  if (auth.toLowerCase().startsWith('bearer ')) {
    const parsed = parseSessionToken(auth.slice(7).trim());
    if (parsed) return parsed;
  }
  if (typeof bodyToken === 'string' && bodyToken.trim()) {
    return parseSessionToken(bodyToken.trim());
  }
  return null;
}

export function isSecureHayLingoRequest(request: Request): boolean {
  const proto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
  return proto === 'https' || request.url.startsWith('https://');
}

export function attachHayLingoCookie(res: NextResponse, request: Request, token: string): void {
  res.cookies.set({
    name: HAYLINGO_SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureHayLingoRequest(request),
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export function clearHayLingoCookie(res: NextResponse, request: Request): void {
  res.cookies.set({
    name: HAYLINGO_SESSION_COOKIE,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureHayLingoRequest(request),
    path: '/',
    maxAge: 0,
  });
}

export function generateOneTimeToken(): { raw: string; hash: string } {
  const raw = crypto.randomBytes(32).toString('base64url');
  const hash = crypto.createHash('sha256').update(raw).digest('hex');
  return { raw, hash };
}

export function hashOneTimeToken(raw: string): string {
  return crypto.createHash('sha256').update(String(raw || '')).digest('hex');
}
