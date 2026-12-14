"use client";

import { useEffect, useRef, useState } from "react";
import {
  checkEmailSpoofability,
  DEMO_DNS_REPORTS,
  type CheckStatus,
  type DnsRecordCheck,
  type EmailSpoofReport,
  type OverallGrade,
} from "@/lib/dns-check";

const EXAMPLE_CHIPS: Array<{ grade: OverallGrade; label: string }> = [
  { grade: "vulnerable", label: "See example: Vulnerable" },
  { grade: "partial", label: "See example: Partial" },
  { grade: "pass", label: "See example: Pass" },
];

type IconProps = { className?: string };

function ShieldCheckIcon({ className }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function AlertTriangleIcon({ className }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <path d="M12 9v4M12 17h.01" />
    </svg>
  );
}

function ShieldXIcon({ className }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m14.5 9.5-5 5M9.5 9.5l5 5" />
    </svg>
  );
}

function SpinnerIcon({ className }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={`animate-spin ${className ?? ""}`}
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="2.5"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

const GRADE_META: Record<
  OverallGrade,
  {
    label: string;
    containerClass: string;
    badgeClass: string;
    icon: (props: IconProps) => React.ReactElement;
  }
> = {
  pass: {
    label: "Pass — Strong Anti-Spoofing",
    containerClass: "border-emerald-400/40 bg-emerald-400/5",
    badgeClass: "border-emerald-400/60 bg-emerald-400/15 text-emerald-300",
    icon: ShieldCheckIcon,
  },
  partial: {
    label: "Partial — Room to Tighten",
    containerClass: "border-amber-400/40 bg-amber-400/5",
    badgeClass: "border-amber-400/60 bg-amber-400/15 text-amber-300",
    icon: AlertTriangleIcon,
  },
  vulnerable: {
    label: "Vulnerable — Spoofing Risk",
    containerClass: "border-rose-400/40 bg-rose-400/5",
    badgeClass: "border-rose-400/60 bg-rose-400/15 text-rose-300",
    icon: ShieldXIcon,
  },
};

const STATUS_META: Record<CheckStatus, { label: string; className: string }> = {
  pass: {
    label: "Pass",
    className: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
  },
  partial: {
    label: "Partial",
    className: "border-amber-400/40 bg-amber-400/10 text-amber-300",
  },
  fail: {
    label: "Missing or Weak",
    className: "border-rose-400/40 bg-rose-400/10 text-rose-300",
  },
};

type ProtocolKey = "spf" | "dmarc" | "dkim";

const PROTOCOL_KEYS: ProtocolKey[] = ["spf", "dmarc", "dkim"];

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to a temporary textarea below.
  }

  if (typeof document === "undefined") return false;
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

export default function EmailSpoofChecker() {
  const [domainInput, setDomainInput] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<EmailSpoofReport | null>(null);
  const [copiedProtocol, setCopiedProtocol] = useState<ProtocolKey | null>(null);
  const requestIdRef = useRef(0);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = domainInput.trim();
    if (!input || isChecking) return;

    const requestId = ++requestIdRef.current;
    setIsChecking(true);
    setError(null);
    setReport(null);
    setCopiedProtocol(null);

    try {
      const result = await checkEmailSpoofability(input);
      if (requestIdRef.current === requestId) {
        setReport({ ...result, isDemo: false });
      }
    } catch (err) {
      if (requestIdRef.current === requestId) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to reach Cloudflare DNS-over-HTTPS from your browser.",
        );
      }
    } finally {
      if (requestIdRef.current === requestId) {
        setIsChecking(false);
      }
    }
  }

  function handleExampleClick(grade: OverallGrade) {
    const demo = Object.values(DEMO_DNS_REPORTS).find(
      (item) => item.overallGrade === grade,
    );
    if (!demo) return;

    requestIdRef.current += 1;
    setIsChecking(false);
    setDomainInput(demo.domain);
    setError(null);
    setCopiedProtocol(null);
    setReport({ ...demo, isDemo: true });
  }

  async function handleCopyFix(protocol: ProtocolKey, check: DnsRecordCheck) {
    if (!check.fixSnippet) return;
    const copied = await copyTextToClipboard(check.fixSnippet);
    if (!copied) return;
    setCopiedProtocol(protocol);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedProtocol(null), 2000);
  }

  function renderProtocolCard(protocol: ProtocolKey, check: DnsRecordCheck) {
    const statusMeta = STATUS_META[check.status];

    return (
      <section
        key={protocol}
        className="prep-card prep-card-hover min-w-0 rounded-xl p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-base font-bold text-foreground">
            {check.protocol}
          </h4>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.className}`}
          >
            {statusMeta.label}
          </span>
        </div>

        <p className="mt-2.5 text-sm font-semibold text-foreground">
          {check.headline}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          {check.explanation}
        </p>

        {check.rawRecord && (
          <pre className="prep-mono mt-3 min-w-0 overflow-x-auto whitespace-pre-wrap break-all rounded-lg border border-border bg-background p-3 text-xs leading-relaxed text-foreground">
            {check.rawRecord}
          </pre>
        )}

        {check.fixSnippet && (
          <div className="mt-4 min-w-0 rounded-lg border border-emerald-400/25 bg-emerald-400/5 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                Suggested fix
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyFix(protocol, check)}
                  className="prep-btn rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-foreground hover:border-accent hover:text-accent"
                >
                  Copy fix
                </button>
                {copiedProtocol === protocol && (
                  <span
                    role="status"
                    className="text-xs font-semibold text-emerald-300"
                  >
                    Copied!
                  </span>
                )}
              </div>
            </div>
            <pre className="prep-mono mt-2 min-w-0 overflow-x-auto whitespace-pre-wrap break-all rounded-md border border-border bg-background p-2.5 text-xs leading-relaxed text-foreground">
              {check.fixSnippet}
            </pre>
            {check.fixNote && (
              <p className="mt-2.5 text-xs leading-relaxed text-muted">
                {check.fixNote}
              </p>
            )}
          </div>
        )}
      </section>
    );
  }

  const gradeMeta = report ? GRADE_META[report.overallGrade] : null;
  const GradeIcon = gradeMeta?.icon ?? null;

  return (
    <div className="space-y-5">
      <div
        role="note"
        className="prep-card flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm leading-relaxed text-muted"
      >
        <svg
          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
        <span>
          Runs directly from your browser via Cloudflare DNS-over-HTTPS (1.1.1.1).
          Preparing for AI never sees or logs the domain you check.
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <label htmlFor="spoof-domain-input" className="sr-only">
            Domain name to check
          </label>
          <div className="min-w-0 flex-1 rounded-lg border border-border bg-surface transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/45">
            <input
              id="spoof-domain-input"
              type="text"
              value={domainInput}
              onChange={(event) => setDomainInput(event.target.value)}
              placeholder="e.g. yourcompany.co.uk"
              autoComplete="off"
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
              inputMode="url"
              className="w-full min-w-0 rounded-lg bg-transparent px-3.5 py-2.5 text-base text-foreground placeholder:text-muted/60 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={isChecking || !domainInput.trim()}
            aria-busy={isChecking}
            className="prep-btn inline-flex items-center justify-center gap-2 rounded-lg border border-accent bg-accent px-5 py-2.5 text-sm font-semibold text-slate-900 hover:border-accent-hover hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isChecking && <SpinnerIcon className="h-4 w-4" />}
            {isChecking ? "Checking…" : "Check Domain"}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted">Quick examples:</span>
          {EXAMPLE_CHIPS.map((chip) => (
            <button
              key={chip.grade}
              type="button"
              onClick={() => handleExampleClick(chip.grade)}
              className="prep-btn prep-mono rounded-full border border-dashed border-border bg-transparent px-3 py-1 text-xs text-muted hover:border-accent hover:text-accent"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </form>

      {isChecking && (
        <div
          role="status"
          aria-live="polite"
          className="prep-card flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm text-muted"
        >
          <SpinnerIcon className="h-4 w-4 shrink-0 text-accent" />
          <span>Querying Cloudflare DNS-over-HTTPS for records…</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-400/50 bg-rose-400/10 p-4"
        >
          <h4 className="text-sm font-bold text-rose-300">
            We couldn&apos;t complete this check
          </h4>
          <p className="mt-1 text-sm leading-relaxed text-foreground">
            {error}
          </p>
        </div>
      )}

      {report && gradeMeta && (
        <div aria-live="polite" className="prep-panel-enter space-y-4">
          <section
            className={`rounded-xl border p-4 sm:p-5 ${gradeMeta.containerClass}`}
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-sm font-extrabold tracking-tight ${gradeMeta.badgeClass}`}
              >
                {GradeIcon && <GradeIcon className="h-4 w-4" />}
                {gradeMeta.label}
              </span>
              {report.isDemo && (
                <span className="rounded-full border border-border bg-background/70 px-2.5 py-1 text-xs font-semibold text-muted">
                  Example report
                </span>
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <h3 className="prep-mono break-all text-lg font-bold text-foreground">
                {report.domain}
              </h3>
              <span className="text-xs text-muted">
                · Checked: {report.checkedAt}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-foreground">
              {report.overallSummary}
            </p>

            <div className="mt-4 grid grid-cols-3 gap-1.5 sm:gap-2.5">
              {PROTOCOL_KEYS.map((protocol) => {
                const check = report[protocol];
                const statusMeta = STATUS_META[check.status];
                return (
                  <div
                    key={protocol}
                    className="min-w-0 rounded-lg border border-border bg-background/60 p-2 sm:p-3"
                  >
                    <span className="prep-mono block text-[11px] font-bold uppercase tracking-wider text-foreground">
                      {check.protocol}
                    </span>
                    <span
                      className={`mt-1.5 inline-block rounded-full border px-1.5 py-0.5 text-center text-[10px] font-semibold leading-tight sm:px-2.5 sm:text-xs ${statusMeta.className}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="grid min-w-0 gap-4">
            {renderProtocolCard("spf", report.spf)}
            {renderProtocolCard("dmarc", report.dmarc)}
            {renderProtocolCard("dkim", report.dkim)}
          </div>
        </div>
      )}
    </div>
  );
}
