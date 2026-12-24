"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, ShieldCheck, Terminal } from "lucide-react";
import { getTerminalOutput, UI_COPY } from "../data";
import type { Lang } from "../types";

interface Entry {
  id: number;
  command: string;
  lines: string[];
}

const QUICK_COMMANDS = [
  "whoami",
  "about",
  "skills",
  "projects",
  "network",
  "services",
  "contact",
  "help",
  "clear",
];

export default function TerminalSection({ lang }: { lang: Lang }) {
  const t = UI_COPY[lang];
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [entries, setEntries] = useState<Entry[]>(() => [
    {
      id: 1,
      command: "whoami",
      lines: getTerminalOutput("whoami", lang) as string[],
    },
  ]);
  const outputRef = useRef<HTMLDivElement | null>(null);
  const nextId = useRef(2);

  useEffect(() => {
    setEntries([
      {
        id: nextId.current++,
        command: "whoami",
        lines: getTerminalOutput("whoami", lang) as string[],
      },
    ]);
  }, [lang]);

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [entries]);

  const execute = (raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;

    const result = getTerminalOutput(cmd, lang);
    setHistory((prev) => [cmd, ...prev.filter((item) => item !== cmd)].slice(0, 20));
    setHistoryIndex(-1);
    setInput("");

    if (result === "__CLEAR__") {
      setEntries([]);
      return;
    }

    setEntries((prev) => [
      ...prev,
      { id: nextId.current++, command: cmd, lines: result },
    ]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!history.length) return;
      const next = Math.min(historyIndex + 1, history.length - 1);
      setHistoryIndex(next);
      setInput(history[next]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex <= 0) {
        setHistoryIndex(-1);
        setInput("");
        return;
      }
      const next = historyIndex - 1;
      setHistoryIndex(next);
      setInput(history[next]);
    } else if (e.key === "Tab") {
      e.preventDefault();
      const lower = input.trim().toLowerCase();
      if (!lower) return;
      const match = QUICK_COMMANDS.find((c) => c.startsWith(lower));
      if (match) setInput(match);
    }
  };

  return (
    <section className="sd-section mx-auto max-w-[1360px] px-4 py-12 sm:px-6 sm:py-14">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="sd-kicker">{t.terminalKicker}</span>
          <h2 className="mt-2 text-[clamp(1.4rem,2.5vw,2rem)] font-bold tracking-[-0.025em] text-[#E5E7EB]">
            {t.terminalTitle}
          </h2>
        </div>
        <div className="sd-mono inline-flex items-center gap-2 rounded-[2px] border border-[#1A2432] bg-[#0A1018] px-3 py-1.5 text-[10px] text-[#7D8999]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#55C9A5]" />
          <span>{t.terminalNote}</span>
        </div>
      </div>

      <div className="sd-card sd-crosshairs overflow-hidden">
        {/* Terminal Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1A2432] bg-[#0D1520] px-4 py-2.5">
          <div className="sd-mono flex items-center gap-2 text-[11px] text-[#E5E7EB]">
            <Terminal className="h-3.5 w-3.5 text-[#55C9A5]" />
            <span>sipan@noc-demo:~</span>
            <span className="text-[#7D8999]">[simulated]</span>
          </div>

          <button
            type="button"
            onClick={() => setEntries([])}
            className="sd-mono inline-flex items-center gap-1 rounded-[2px] border border-[#1A2432] bg-[#0A1018] px-2.5 py-1 text-[10px] text-[#7D8999] hover:border-[#55C9A5]/50 hover:text-[#55C9A5]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>clear</span>
          </button>
        </div>

        {/* Quick Command Pills */}
        <div className="flex flex-wrap gap-1.5 border-b border-[#1A2432] bg-[#070C12] px-4 py-2">
          {QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => execute(cmd)}
              className="sd-mono rounded-[1px] border border-[#1A2432] bg-[#0A1018] px-2 py-0.5 text-[10px] text-[#7D8999] transition-colors hover:border-[#55C9A5]/50 hover:text-[#55C9A5]"
            >
              $ {cmd}
            </button>
          ))}
        </div>

        {/* Output Buffer */}
        <div
          ref={outputRef}
          className="sd-mono sd-noc-scroll h-[280px] overflow-y-auto bg-[#05080D] p-4 text-[12px] leading-[1.65]"
          aria-live="polite"
        >
          {entries.length === 0 && (
            <p className="text-[#566375]">// buffer cleared — type &quot;help&quot; to begin</p>
          )}
          {entries.map((entry) => (
            <div key={entry.id} className="mb-3.5 last:mb-0">
              <div className="flex items-center gap-2 text-[#E5E7EB]">
                <span className="text-[#55C9A5]">sipan@noc-demo:~$</span>
                <span>{entry.command}</span>
              </div>
              <div className="mt-1 space-y-0.5 pl-3 border-l border-[#1A2432] text-[#A8B3C2]">
                {entry.lines.map((line, i) => (
                  <pre key={i} className="m-0 whitespace-pre-wrap break-words font-inherit">
                    {line}
                  </pre>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Input Line */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            execute(input);
          }}
          className="flex items-center gap-2 border-t border-[#1A2432] bg-[#0A1018] px-4 py-3"
        >
          <span className="sd-mono shrink-0 text-[12px] font-semibold text-[#55C9A5]">
            sipan@noc-demo:~$
          </span>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t.terminalPlaceholder}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            aria-label="Simulated terminal input"
            className="sd-mono w-full bg-transparent text-[12.5px] text-[#E5E7EB] placeholder-[#526072] focus:outline-none"
          />
        </form>
      </div>
    </section>
  );
}
