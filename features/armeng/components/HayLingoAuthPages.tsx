'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
} from 'lucide-react';
import {
  cloudLogin,
  cloudLogout,
  cloudRegister,
  getStoredCloudSession,
} from '../lib/cloud-sync';
import { learningRepository } from '../lib/storage';

function useArmengPrefix(): string {
  const [prefix, setPrefix] = useState('');
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/armeng')) {
      setPrefix('/armeng');
    }
  }, []);
  return prefix;
}

function AuthShell({
  title,
  subtitle,
  badge,
  children,
}: {
  title: string;
  subtitle: string;
  badge: string;
  children: React.ReactNode;
}) {
  const prefix = useArmengPrefix();
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <Link href={`${prefix}/`} className="inline-flex items-center gap-1.5 hover:text-emerald-400 transition">
            <ArrowLeft size={14} /> HayLingo Գլխավոր
          </Link>
          <Link href={`${prefix}/guest`} className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-semibold">
            <Sparkles size={13} /> Առանց գրանցման (Guest)
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 md:p-7 shadow-2xl space-y-5">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[11px] font-bold">
              <ShieldCheck size={13} /> {badge}
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-white">{title}</h1>
            <p className="text-sm text-slate-400">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

export function HayLingoLoginPage() {
  const router = useRouter();
  const prefix = useArmengPrefix();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const localProgress = learningRepository.loadProgressSync();
      const res = await cloudLogin(email.trim(), password, localProgress);
      if (!res.ok) {
        setError(res.errorAm || 'Մուտքը ձախողվեց։');
        return;
      }
      if (res.progressData) await learningRepository.saveProgress(res.progressData);
      setSuccess(res.messageAm || 'Մուտքը հաջողվեց։');
      setTimeout(() => router.push(`${prefix}/dashboard`), 450);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      badge="HayLingo Account · Secure Login"
      title="Մուտք HayLingo"
      subtitle="Մուտք գործեք՝ ձեր առաջընթացը, բառապաշարը և AI ուսուցչի պատմությունը համաժամեցնելու համար։"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-300">Էլ. փոստ</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-300">Գաղտնաբառ</span>
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
        </label>

        {error && <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</p>}
        {success && <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">{success}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-4 py-2.5 text-sm font-bold text-white transition"
        >
          <LogIn size={16} /> {busy ? 'Ստուգվում է…' : 'Մուտք գործել'}
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-xs text-slate-400">
        <Link href={`${prefix}/forgot-password`} className="hover:text-emerald-400">Մոռացե՞լ եք գաղտնաբառը</Link>
        <Link href={`${prefix}/register`} className="text-emerald-400 font-semibold hover:text-emerald-300">Ստեղծել նոր հաշիվ →</Link>
      </div>
    </AuthShell>
  );
}

export function HayLingoRegisterPage() {
  const router = useRouter();
  const prefix = useArmengPrefix();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [targetLevel, setTargetLevel] = useState('A1');
  const [migrateGuest, setMigrateGuest] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (password.length < 8) {
      setError('Գաղտնաբառը պետք է պարունակի առնվազն 8 նիշ։');
      return;
    }
    setBusy(true);
    try {
      const localProgress = migrateGuest ? learningRepository.loadProgressSync() : undefined;
      if (localProgress && displayName.trim()) {
        localProgress.userName = displayName.trim();
        localProgress.profile.firstName = displayName.trim();
      }
      const res = await cloudRegister(email.trim(), password, localProgress, {
        displayName: displayName.trim(),
        targetLevel,
      });
      if (!res.ok) {
        setError(res.errorAm || 'Գրանցումը ձախողվեց։');
        return;
      }
      setSuccess(res.messageAm || 'Գրանցումը հաջողվեց։');
      setTimeout(() => router.push(`${prefix}/dashboard`), 600);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      badge="HayLingo · Անվճար գրանցում"
      title="Ստեղծել HayLingo հաշիվ"
      subtitle="Պահպանեք ձեր առաջընթացը բոլոր սարքերում, օգտվեք Spaced Repetition-ից և Claude AI ուսուցչից։"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-300">Անուն</span>
          <input
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Օր․՝ Արամ"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-300">Էլ. փոստ</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-300">Գաղտնաբառ (առնվ. 8 նիշ)</span>
          <input
            type="password"
            required
            minLength={8}
            maxLength={128}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Առնվազն 8 նիշ"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-300">Նպատակային CEFR մակարդակ</span>
          <select
            value={targetLevel}
            onChange={(e) => setTargetLevel(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
          >
            {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) => (
              <option key={lvl} value={lvl}>{lvl}</option>
            ))}
          </select>
        </label>

        <label className="flex items-start gap-2.5 text-xs text-slate-300 pt-1">
          <input
            type="checkbox"
            checked={migrateGuest}
            onChange={(e) => setMigrateGuest(e.target.checked)}
            className="mt-0.5 rounded border-slate-600"
          />
          <span>Անվտանգ տեղափոխել այս սարքում կուտակված Guest առաջընթացը իմ նոր հաշիվ։</span>
        </label>

        {error && <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</p>}
        {success && <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">{success}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-4 py-2.5 text-sm font-bold text-white transition"
        >
          <UserPlus size={16} /> {busy ? 'Գրանցվում է…' : 'Գրանցվել'}
        </button>
      </form>

      <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs text-slate-400">
        <span>Արդեն ունե՞ք հաշիվ</span>
        <Link href={`${prefix}/login`} className="text-emerald-400 font-semibold hover:text-emerald-300">Մուտք գործել →</Link>
      </div>
    </AuthShell>
  );
}

export function HayLingoForgotPasswordPage() {
  const prefix = useArmengPrefix();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    setErr('');
    try {
      const r = await fetch('/api/armeng/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const d = await r.json();
      if (!r.ok || !d.ok) setErr(d.errorAm || 'Հարցումը ձախողվեց։');
      else setMsg(d.messageAm);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      badge="Գաղտնաբառի վերականգնում"
      title="Մոռացե՞լ եք գաղտնաբառը"
      subtitle="Մուտքագրեք ձեր էլ. փոստը՝ վերականգնման մեկանգամյա հղում ստանալու համար։"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-300">Էլ. փոստ</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
        </label>
        {err && <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{err}</p>}
        {msg && <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">{msg}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-4 py-2.5 text-sm font-bold text-white"
        >
          <Mail size={16} /> {busy ? 'Ուղարկվում է…' : 'Ուղարկել հղումը'}
        </button>
      </form>
      <div className="pt-2 border-t border-slate-800 text-xs text-slate-400">
        <Link href={`${prefix}/login`} className="hover:text-emerald-400">← Վերադառնալ մուտք</Link>
      </div>
    </AuthShell>
  );
}

export function HayLingoResetPasswordPage() {
  const params = useSearchParams();
  const router = useRouter();
  const prefix = useArmengPrefix();
  const [token, setToken] = useState(params.get('token') || '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    if (password.length < 8) {
      setErr('Գաղտնաբառը պետք է լինի առնվազն 8 նիշ։');
      return;
    }
    if (password !== confirm) {
      setErr('Գաղտնաբառերը չեն համընկնում։');
      return;
    }
    setBusy(true);
    try {
      const r = await fetch('/api/armeng/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const d = await r.json();
      if (!r.ok || !d.ok) setErr(d.errorAm || 'Չհաջողվեց փոխել գաղտնաբառը։');
      else {
        setMsg(d.messageAm);
        setTimeout(() => router.push(`${prefix}/login`), 1000);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      badge="Նոր գաղտնաբառ"
      title="Սահմանել նոր գաղտնաբառ"
      subtitle="Գաղտնաբառի փոփոխությունից հետո բոլոր հին սեսիաները ավտոմատ կփակվեն։"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-300">Վերականգնման կոդ (Token)</span>
          <input
            type="text"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Տեղադրեք token-ը"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white font-mono focus:border-emerald-500 focus:outline-none"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-300">Նոր գաղտնաբառ (առնվ. 8 նիշ)</span>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-300">Կրկնել նոր գաղտնաբառը</span>
          <input
            type="password"
            required
            minLength={8}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
        </label>
        {err && <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{err}</p>}
        {msg && <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">{msg}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-4 py-2.5 text-sm font-bold text-white"
        >
          <KeyRound size={16} /> {busy ? 'Պահպանվում է…' : 'Թարմացնել գաղտնաբառը'}
        </button>
      </form>
    </AuthShell>
  );
}

export function HayLingoVerifyEmailPage() {
  const params = useSearchParams();
  const prefix = useArmengPrefix();
  const [token, setToken] = useState(params.get('token') || '');
  const [status, setStatus] = useState<'idle' | 'busy' | 'ok' | 'err'>('idle');
  const [msg, setMsg] = useState('');

  const verify = async (rawToken: string) => {
    setStatus('busy');
    setMsg('');
    const r = await fetch('/api/armeng/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: rawToken }),
    });
    const d = await r.json();
    if (!r.ok || !d.ok) {
      setStatus('err');
      setMsg(d.errorAm || 'Հաստատումը ձախողվեց։');
    } else {
      setStatus('ok');
      setMsg(d.messageAm);
    }
  };

  useEffect(() => {
    const t = params.get('token');
    if (t) void verify(t);
  }, [params]);

  const resend = async () => {
    setStatus('busy');
    const r = await fetch('/api/armeng/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resend: true }),
    });
    const d = await r.json();
    setStatus(r.ok && d.ok ? 'ok' : 'err');
    setMsg(d.messageAm || d.errorAm || 'Ավարտվեց։');
  };

  return (
    <AuthShell
      badge="Էլ. փոստի հաստատում"
      title="Հաստատել էլ. փոստի հասցեն"
      subtitle="Մուտքագրեք հաստատման կոդը կամ բացեք էլ. փոստով ստացված հղումը։"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void verify(token);
        }}
        className="space-y-3.5"
      >
        <input
          type="text"
          required
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="Հաստատման token"
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white font-mono focus:border-emerald-500 focus:outline-none"
        />
        {msg && (
          <p
            className={`rounded-xl border px-3 py-2 text-xs ${
              status === 'ok'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
            }`}
          >
            {msg}
          </p>
        )}
        <button
          type="submit"
          disabled={status === 'busy'}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-sm font-bold text-white"
        >
          <CheckCircle2 size={16} /> Հաստատել
        </button>
      </form>
      <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs text-slate-400">
        <button type="button" onClick={resend} className="hover:text-emerald-400">Կրկին ուղարկել</button>
        <Link href={`${prefix}/dashboard`} className="text-emerald-400 font-semibold">Դեպի վահանակ →</Link>
      </div>
    </AuthShell>
  );
}

export function HayLingoAccountHeaderBar() {
  const prefix = useArmengPrefix();
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    const s = getStoredCloudSession();
    if (s?.email) setEmail(s.email);
    fetch('/api/armeng/auth/me', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d?.authenticated && d?.user?.email) setEmail(d.user.email);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="w-full bg-slate-900 border-b border-slate-800 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
      <div className="flex items-center gap-3">
        <Link href={`${prefix}/dashboard`} className="font-bold text-emerald-400 hover:text-emerald-300">
          HayLingo
        </Link>
        <Link href={`${prefix}/guest`} className="text-slate-300 hover:text-white">Guest ռեժիմ</Link>
        <Link href={`${prefix}/profile`} className="text-slate-300 hover:text-white">Անձնական էջ</Link>
        <Link href={`${prefix}/settings`} className="text-slate-300 hover:text-white">Կարգավորումներ</Link>
      </div>
      <div className="flex items-center gap-2">
        {email ? (
          <>
            <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
              <User size={13} /> {email}
            </span>
            <button
              type="button"
              onClick={async () => {
                await cloudLogout();
                setEmail(null);
                window.location.href = `${prefix}/login`;
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 hover:bg-slate-800"
            >
              <LogOut size={12} /> Ելք
            </button>
          </>
        ) : (
          <>
            <Link href={`${prefix}/login`} className="rounded-lg border border-slate-700 px-2.5 py-1 hover:bg-slate-800">
              Մուտք
            </Link>
            <Link href={`${prefix}/register`} className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1 font-semibold text-white">
              Գրանցվել
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
