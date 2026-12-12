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

const GRADE_META: Record<
  OverallGrade,
  { label: string; containerClass: string; badgeClass: string }
> = {
  pass: {
    label: "Pass — Strong Anti-Spoofing",
    containerClass: "border-emerald-400/40 bg-emerald-400/5",
    badgeClass: "border-emerald-400/60 bg-emerald-400/15 text-emerald-300",
  },
  partial: {
    label: "Partial — Room to Tighten",
    containerClass: "border-amber-400/40 bg-amber-400/5",
    badgeClass: "border-amber-400/60 bg-amber-400/15 text-amber-300",
  },
  vulnerable: {
    label: "Vulnerable — Spoofing Risk",
    containerClass: "border-rose-400/40 bg-rose-400/5",
    badgeClass: "border-rose-400/60 bg-rose-400/15 text-rose-300",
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
        className="rounded-xl border border-border bg-surface p-5"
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
          <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-all rounded-lg border border-border bg-background p-3 font-mono text-xs leading-relaxed text-foreground">
            {check.rawRecord}
          </pre>
        )}

        {check.fixSnippet && (
          <div className="mt-4 rounded-lg border border-emerald-400/25 bg-emerald-400/5 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                Suggested fix
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyFix(protocol, check)}
                  className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-foreground transition-colors hover:border-accent hover:text-accent"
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
            <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all rounded-md border border-border bg-background p-2.5 font-mono text-xs leading-relaxed text-foreground">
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

  return (
    <div className="space-y-5">
      <div
        role="note"
        className="rounded-lg border border-border bg-surface px-4 py-3 text-sm leading-relaxed text-muted"
      >
        <span className="mr-1.5" aria-hidden="true">
          🔒
        </span>
        Runs directly from your browser via Cloudflare DNS-over-HTTPS (1.1.1.1).
        Preparing for AI never sees or logs the domain you check.
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <label htmlFor="spoof-domain-input" className="sr-only">
            Domain name to check
          </label>
          <input
            id="spoof-domain-input"
            type="text"
            value={domainInput}
            onChange={(event) => setDomainInput(event.target.value)}
            placeholder="e.g. yourcompany.co.uk"
            autoComplete="off"
            spellCheck={false}
            className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted/60 focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            disabled={isChecking || !domainInput.trim()}
            aria-busy={isChecking}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-accent bg-accent px-5 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:border-accent-hover hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isChecking && (
              <span
                aria-hidden="true"
                className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-slate-900/30 border-t-slate-900"
              />
            )}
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
              className="rounded-full border border-dashed border-border bg-transparent px-3 py-1 font-mono text-xs text-muted transition-colors hover:border-accent hover:text-accent"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </form>

      {isChecking && (
        <p role="status" className="text-sm text-muted">
          Querying Cloudflare DNS-over-HTTPS for records…
        </p>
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
        <div aria-live="polite" className="space-y-4">
          <section
            className={`rounded-xl border p-5 ${gradeMeta.containerClass}`}
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`rounded-full border px-3.5 py-1 text-sm font-extrabold tracking-tight ${gradeMeta.badgeClass}`}
              >
                {gradeMeta.label}
              </span>
              {report.isDemo && (
                <span className="rounded-full border border-border bg-background/70 px-2.5 py-1 text-xs font-semibold text-muted">
                  Example report
                </span>
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <h3 className="break-all text-lg font-bold text-foreground">
                {report.domain}
              </h3>
              <span className="text-xs text-muted">
                · Checked: {report.checkedAt}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-foreground">
              {report.overallSummary}
            </p>
          </section>

          <div className="grid gap-4">
            {renderProtocolCard("spf", report.spf)}
            {renderProtocolCard("dmarc", report.dmarc)}
            {renderProtocolCard("dkim", report.dkim)}
          </div>
        </div>
      )}
    </div>
  );
}
