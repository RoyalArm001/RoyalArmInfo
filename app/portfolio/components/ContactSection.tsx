"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUp,
  Check,
  Copy,
  ExternalLink,
  Mail,
  Send,
} from "lucide-react";
import { CONTACT_CHANNELS, NAV_ITEMS, PROFILE, ROUTE_PATHS, UI_COPY } from "../data";
import type { ContactChannel, Lang } from "../types";

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

const CHANNEL_ICON: Record<ContactChannel["id"], React.ComponentType<{ className?: string }>> = {
  email: Mail,
  github: GitHubIcon,
  linkedin: LinkedInIcon,
  telegram: Send,
};

interface ContactSectionProps {
  lang: Lang;
  onLangChange: (next: Lang) => void;
}

export default function ContactSection({ lang, onLangChange }: ContactSectionProps) {
  const t = UI_COPY[lang];
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "mailto" | "error">("idle");

  const handleCopy = async (channel: ContactChannel) => {
    try {
      await navigator.clipboard.writeText(channel.value);
      setCopiedId(channel.id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      setCopiedId(null);
    }
  };

  const openMailtoDraft = () => {
    const subject = encodeURIComponent(topic.trim() || `Portfolio Inquiry — ${name.trim()}`);
    const body = encodeURIComponent(
      `Name: ${name.trim()}\nEmail: ${email.trim()}\n\n${message.trim()}`,
    );
    window.location.href = `mailto:${PROFILE.email}?subject=${subject}&body=${body}`;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      setStatus("error");
      return;
    }

    setStatus("sending");
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: "via-portfolio",
          email: email.trim(),
          location: PROFILE.location.en,
          requestType: "Portfolio Inquiry",
          service: topic.trim() || "Infrastructure / Web",
          contactMethod: "Email",
          details: message.trim(),
        }),
      });
      if (res.ok) {
        setStatus("sent");
        setName("");
        setEmail("");
        setTopic("");
        setMessage("");
        return;
      }
      // Static cPanel hosting or unconfigured backend falls back smoothly to mailto.
      openMailtoDraft();
      setStatus("mailto");
    } catch {
      openMailtoDraft();
      setStatus("mailto");
    }
  };

  return (
    <>
      <section
        id="contact"
        className="sd-section mx-auto max-w-[1360px] px-4 pt-12 pb-16 sm:px-6 sm:pt-16"
      >
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Left heading & direct channels */}
          <div className="flex flex-col justify-between gap-6 lg:col-span-6">
            <div>
              <span className="sd-kicker">{t.contactKicker}</span>
              <h2 className="sd-mono mt-3 text-[clamp(1.75rem,3.4vw,2.75rem)] font-bold leading-[1.12] tracking-[-0.03em] text-[#E5E7EB]">
                {t.contactHeading.replace(/_$/, "")}
                <span className="text-[#55C9A5]">_</span>
                <span className="sd-cursor" aria-hidden="true" />
              </h2>
              <p className="mt-4 max-w-[54ch] text-[14.5px] leading-[1.7] text-[#7D8999]">
                {t.contactSub}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {CONTACT_CHANNELS.map((channel) => {
                const Icon = CHANNEL_ICON[channel.id];
                const isCopied = copiedId === channel.id;
                return (
                  <div
                    key={channel.id}
                    className="sd-card flex flex-col justify-between p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#1A2432] bg-[#0D1520] text-[#55C9A5]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span
                        className={`sd-mono rounded-[1px] border px-1.5 py-0.5 text-[8.5px] tracking-[0.1em] ${
                          channel.isPlaceholder
                            ? "border-[#D4A756]/35 text-[#D4A756]"
                            : "border-[#55C9A5]/35 text-[#55C9A5]"
                        }`}
                      >
                        {channel.isPlaceholder ? "PLACEHOLDER" : channel.label}
                      </span>
                    </div>

                    <div className="mt-3">
                      <p className="sd-mono text-[10px] tracking-[0.12em] text-[#7D8999]">
                        {channel.label}
                      </p>
                      <a
                        href={channel.href}
                        target={channel.id === "email" ? undefined : "_blank"}
                        rel={channel.id === "email" ? undefined : "noopener noreferrer"}
                        className="sd-mono mt-1 flex items-center gap-1.5 break-all text-[12px] font-medium text-[#E5E7EB] hover:text-[#55C9A5]"
                      >
                        <span>{channel.value}</span>
                        {channel.id !== "email" && (
                          <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                        )}
                      </a>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-[#1A2432] pt-2.5">
                      <span className="text-[11px] text-[#7D8999]">
                        {channel.note[lang]}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(channel)}
                        className="sd-mono inline-flex items-center gap-1 text-[10px] text-[#55C9A5] hover:underline"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3 w-3" />
                            <span>{t.copiedBtn}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>{t.copyBtn}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Contact Form */}
          <form
            onSubmit={handleSubmit}
            className="sd-card sd-crosshairs flex flex-col justify-between p-6 lg:col-span-6"
            noValidate
          >
            <div>
              <div className="flex items-center justify-between border-b border-[#1A2432] pb-3.5">
                <h3 className="sd-mono text-[12px] font-semibold tracking-[0.12em] text-[#E5E7EB]">
                  {t.formTitle.toUpperCase()}
                </h3>
                <span className="sd-mono text-[10px] text-[#55C9A5]">POST // INQUIRY</span>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="sd-mono mb-1.5 block text-[10px] tracking-[0.12em] text-[#7D8999]">
                    {t.formName} *
                  </span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full rounded-[2px] border border-[#1A2432] bg-[#060A10] px-3 py-2.5 text-[13.5px] text-[#E5E7EB] placeholder-[#4B586A] transition-colors focus:border-[#55C9A5] focus:outline-none"
                    placeholder="Sipan / Organization"
                  />
                </label>

                <label className="block">
                  <span className="sd-mono mb-1.5 block text-[10px] tracking-[0.12em] text-[#7D8999]">
                    {t.formEmail} *
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full rounded-[2px] border border-[#1A2432] bg-[#060A10] px-3 py-2.5 text-[13.5px] text-[#E5E7EB] placeholder-[#4B586A] transition-colors focus:border-[#55C9A5] focus:outline-none"
                    placeholder="name@domain.com"
                  />
                </label>
              </div>

              <label className="mt-4 block">
                <span className="sd-mono mb-1.5 block text-[10px] tracking-[0.12em] text-[#7D8999]">
                  {t.formTopic}
                </span>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full rounded-[2px] border border-[#1A2432] bg-[#060A10] px-3 py-2.5 text-[13.5px] text-[#E5E7EB] placeholder-[#4B586A] transition-colors focus:border-[#55C9A5] focus:outline-none"
                  placeholder="Network Architecture / Proxmox / Web App"
                />
              </label>

              <label className="mt-4 block">
                <span className="sd-mono mb-1.5 block text-[10px] tracking-[0.12em] text-[#7D8999]">
                  {t.formMessage} *
                </span>
                <textarea
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  className="w-full resize-y rounded-[2px] border border-[#1A2432] bg-[#060A10] px-3 py-2.5 text-[13.5px] text-[#E5E7EB] placeholder-[#4B586A] transition-colors focus:border-[#55C9A5] focus:outline-none"
                  placeholder="..."
                />
              </label>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#1A2432] pt-4">
              <button
                type="submit"
                disabled={status === "sending"}
                className="sd-mono inline-flex items-center gap-2 rounded-[2px] border border-[#55C9A5] bg-[#55C9A5] px-5 py-2.5 text-[12px] font-semibold tracking-[0.08em] text-[#05080D] transition-all hover:bg-[#6bd4b3] disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{status === "sending" ? t.formSending : t.formSubmit}</span>
              </button>

              {status === "error" && (
                <p className="sd-mono text-[11px] text-[#D4A756]">{t.formError}</p>
              )}
              {status === "sent" && (
                <p className="sd-mono text-[11px] text-[#55C9A5]">{t.formSent}</p>
              )}
              {status === "mailto" && (
                <p className="sd-mono text-[11px] text-[#55C9A5]">{t.formMailtoFallback}</p>
              )}
            </div>
          </form>
        </div>
      </section>

      {/* Compact Technical Footer */}
      <footer className="border-t border-[#1A2432] bg-[#04070B]">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <span className="sd-mono flex h-7 w-7 items-center justify-center rounded-[2px] border border-[#55C9A5]/45 bg-[#0A1018] text-[11px] font-bold text-[#55C9A5]">
              {PROFILE.monogram}
            </span>
            <p className="sd-mono text-[11px] text-[#7D8999]">{t.footerCopy}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="hidden md:flex items-center gap-2">
              {NAV_ITEMS.slice(0, 4).map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="sd-mono text-[10px] text-[#7D8999] hover:text-[#55C9A5]"
                >
                  {item.label}
                </a>
              ))}
            </div>

            <div className="flex items-center gap-1 border-l border-[#1A2432] pl-3">
              {(["hy", "en", "ru"] as Lang[]).map((code) => (
                <Link
                  key={code}
                  href={ROUTE_PATHS[code]}
                  onClick={() => onLangChange(code)}
                  className={`sd-mono px-1.5 py-0.5 text-[10px] uppercase ${
                    lang === code ? "text-[#55C9A5]" : "text-[#7D8999] hover:text-[#E5E7EB]"
                  }`}
                >
                  {code}
                </Link>
              ))}
            </div>

            <a
              href="#home"
              className="sd-mono inline-flex items-center gap-1 rounded-[2px] border border-[#1A2432] bg-[#0A1018] px-2.5 py-1 text-[10px] text-[#7D8999] hover:border-[#55C9A5]/50 hover:text-[#55C9A5]"
            >
              <ArrowUp className="h-3 w-3" />
              <span>{t.backToTop}</span>
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
