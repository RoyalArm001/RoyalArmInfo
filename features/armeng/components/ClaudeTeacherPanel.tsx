'use client';

import React, { useEffect, useState } from 'react';
import { Bot, Send, ShieldCheck, Sparkles, Volume2 } from 'lucide-react';
import type { CEFRLevel } from '../lib/types';

const AI_MODES = [
  { id: 'free_tutor', label: 'AI Ուսուցիչ', placeholder: 'Հարցրեք անգլերենի մասին հայերեն կամ անգլերեն…' },
  { id: 'explain_grammar', label: 'Քերականություն', placeholder: 'Օր․՝ Բացատրիր Present Perfect vs Past Simple' },
  { id: 'correct_sentence', label: 'Ուղղել նախադասություն', placeholder: 'Գրեք անգլերեն նախադասություն ուղղման համար…' },
  { id: 'dialogue', label: 'Երկխոսություն', placeholder: 'Սկսեք զրույցը անգլերենով (օր․՝ Hi, I am preparing for a job interview)…' },
  { id: 'custom_lesson', label: 'Անհատական դաս', placeholder: 'Գրեք թեման (օր․՝ Network troubleshooting / Travel at airport)…' },
  { id: 'create_quiz', label: 'Ստեղծել թեստ', placeholder: 'Գրեք թեման՝ 3 հարցից բաղկացած թեստ ստանալու համար…' },
  { id: 'level_check', label: 'Մակարդակի ստուգում', placeholder: 'Գրեք 3–5 նախադասություն անգլերենով՝ ձեր CEFR մակարդակը գնահատելու համար…' },
] as const;

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  model?: string;
  tokens?: string;
}

export default function ClaudeTeacherPanel({
  level,
  onSpeak,
}: {
  level: CEFRLevel;
  onSpeak: (text: string, speed?: 'slow' | 'normal') => void;
}) {
  const [mode, setMode] = useState<(typeof AI_MODES)[number]['id']>('free_tutor');
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [status, setStatus] = useState<{
    available: boolean;
    model: string;
    dailyLimit: number;
    remaining: number | null;
    authenticated: boolean;
  } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let guestId = '';
    try {
      guestId = localStorage.getItem('haylingo_guest_id') || '';
      if (!guestId) {
        guestId = `g_${Math.random().toString(36).slice(2, 12)}`;
        localStorage.setItem('haylingo_guest_id', guestId);
      }
    } catch {}
    fetch(`/api/armeng/ai-teacher?guestId=${encodeURIComponent(guestId)}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok) {
          setStatus({
            available: Boolean(d.available),
            model: String(d.model || 'claude-haiku-4-5'),
            dailyLimit: Number(d.dailyLimit || 5),
            remaining: null,
            authenticated: Boolean(d.authenticated),
          });
          if (Array.isArray(d.history) && d.history.length > 0) {
            const loaded: ChatTurn[] = [];
            for (const h of [...d.history].reverse()) {
              loaded.push({ id: `u-${h.id}`, role: 'user', content: String(h.prompt || '') });
              loaded.push({
                id: `a-${h.id}`,
                role: 'assistant',
                content: String(h.response || ''),
                model: String(h.model || ''),
                tokens: `${h.tokens_in || 0}→${h.tokens_out || 0} tok`,
              });
            }
            setTurns(loaded.slice(-16));
          }
        }
      })
      .catch(() => {});
  }, []);

  const currentMode = AI_MODES.find((m) => m.id === mode) || AI_MODES[0];

  const handleSend = async () => {
    const prompt = input.trim();
    if (!prompt || busy) return;
    setError('');
    setBusy(true);
    setInput('');
    const userTurn: ChatTurn = { id: `u-${Date.now()}`, role: 'user', content: prompt };
    setTurns((prev) => [...prev, userTurn]);

    let guestId = '';
    try {
      guestId = localStorage.getItem('haylingo_guest_id') || '';
    } catch {}

    try {
      const r = await fetch('/api/armeng/ai-teacher', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          level,
          prompt,
          guestId,
          messages: turns.slice(-6).map((t) => ({ role: t.role, content: t.content })),
        }),
      });
      const d = await r.json();
      if (!r.ok || !d.ok) {
        setError(d.errorAm || 'Claude AI հարցումը չհաջողվեց։');
        if (typeof d.remaining === 'number') {
          setStatus((s) => (s ? { ...s, remaining: d.remaining } : s));
        }
        return;
      }
      setTurns((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: String(d.reply || ''),
          model: String(d.model || ''),
          tokens: `${d.tokensIn || 0}→${d.tokensOut || 0} tok`,
        },
      ]);
      if (typeof d.remaining === 'number') {
        setStatus((s) => (s ? { ...s, remaining: d.remaining } : s));
      }
    } catch {
      setError('Կապի սխալ Claude AI ծառայության հետ։');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl p-4 bg-slate-900 text-slate-100 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Bot size={19} />
          </div>
          <div>
            <div className="text-sm font-bold flex items-center gap-2">
              Claude AI Անհատական Ուսուցիչ
              <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${status?.available ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                {status?.available ? `Online · ${status.model}` : 'Կարգավորված չէ (ANTHROPIC_API_KEY)'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Մակարդակ՝ {level} · {status?.authenticated ? 'Գրանցված հաշիվ' : 'Guest ռեժիմ'} · Օրական սահմանաչափ՝ {status?.dailyLimit ?? '—'} հարցում
              {status?.remaining != null ? ` (մնաց՝ ${status.remaining})` : ''}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
          <ShieldCheck size={14} className="text-emerald-400" /> Prompt Guard & Cost Control
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {AI_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              mode === m.id
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200">
          {error}
        </div>
      )}

      <div className="rounded-2xl p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 max-h-[420px] overflow-y-auto">
        {turns.length === 0 ? (
          <div className="text-center py-6 space-y-1.5 text-slate-500 dark:text-slate-400 text-xs">
            <Sparkles size={20} className="mx-auto text-emerald-500" />
            <p className="font-semibold text-sm text-slate-700 dark:text-slate-200">
              Ընտրեք ռեժիմը և գրեք ձեր հարցը կամ նախադասությունը։
            </p>
            <p>Claude AI-ը կբացատրի քերականությունը հայերենով, կուղղի սխալները, կկազմի անհատական դասեր և թեստեր։</p>
          </div>
        ) : (
          turns.map((t) => (
            <div key={t.id} className={`flex ${t.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap ${
                  t.role === 'user'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {t.content}
                {t.role === 'assistant' && (
                  <div className="mt-2 pt-2 border-t border-slate-200/60 dark:border-slate-700 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>{t.model} {t.tokens ? `· ${t.tokens}` : ''}</span>
                    <button
                      type="button"
                      onClick={() => onSpeak(t.content.slice(0, 240), 'normal')}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold"
                    >
                      <Volume2 size={12} /> Լսել
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder={currentMode.placeholder}
          className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
        <button
          type="button"
          disabled={busy}
          onClick={handleSend}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-bold inline-flex items-center gap-1.5"
        >
          <Send size={15} /> {busy ? 'Մտածում է…' : 'Ուղարկել'}
        </button>
      </div>
    </div>
  );
}
