"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  buildChecklistExportMarkdown,
  buildSafeWordMarkdown,
  CHECKLIST_ITEMS,
  PRIORITY_META,
  VOICEMAIL_SCRIPT_TEXT,
  WIRE_SOP_TEXT,
  type PrintPayload,
  type PriorityLevel,
  type TemplateId,
} from "@/lib/prep-kit";

export interface PrepTemplatesProps {
  checkedIds: string[];
  highlightedTemplateId: TemplateId | null;
  onOpenPrint: (payload: PrintPayload) => void;
}

type CopyKey = "safeword" | "wire-sop" | "voicemail" | "checklist";

const PRIORITY_ORDER: PriorityLevel[] = ["p1", "p2", "p3"];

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

interface TemplateCardProps {
  id: string;
  title: string;
  description: string;
  highlighted: boolean;
  children: React.ReactNode;
}

function TemplateCard({
  id,
  title,
  description,
  highlighted,
  children,
}: TemplateCardProps) {
  return (
    <article
      id={id}
      className={`scroll-mt-24 rounded-xl border bg-surface p-5 transition-shadow sm:p-6 ${
        highlighted
          ? "border-accent ring-2 ring-accent/40 shadow-[0_0_0_4px_rgba(251,191,36,0.12)]"
          : "border-border"
      }`}
    >
      <h3 className="text-lg font-bold tracking-tight text-foreground">
        {title}
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p>
      {children}
    </article>
  );
}

export default function PrepTemplates({
  checkedIds,
  highlightedTemplateId,
  onOpenPrint,
}: PrepTemplatesProps) {
  const [safeWordData, setSafeWordData] = useState({
    codeword: "",
    primaryName: "",
    primaryPhone: "",
    backupName: "",
    backupPhone: "",
  });
  const [copiedKey, setCopiedKey] = useState<CopyKey | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!highlightedTemplateId) return;
    const element = document.getElementById(`template-${highlightedTemplateId}`);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [highlightedTemplateId]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const safeWordMarkdown = useMemo(
    () => buildSafeWordMarkdown(safeWordData),
    [safeWordData],
  );

  const checkedSet = useMemo(() => new Set(checkedIds), [checkedIds]);
  const doneCount = useMemo(
    () => CHECKLIST_ITEMS.filter((item) => checkedSet.has(item.id)).length,
    [checkedSet],
  );

  const checklistMarkdown = useMemo(
    () => buildChecklistExportMarkdown(checkedIds, "All items"),
    [checkedIds],
  );

  const checklistItems = useMemo(
    () =>
      PRIORITY_ORDER.map((priority) => ({
        priorityLabel: PRIORITY_META[priority].label,
        items: CHECKLIST_ITEMS.filter((item) => item.priority === priority).map(
          (item) => ({
            title: item.title,
            summary: item.summary,
            minutes: item.minutes,
            checked: checkedSet.has(item.id),
          }),
        ),
      })),
    [checkedSet],
  );

  async function handleCopy(key: CopyKey, text: string) {
    const copied = await copyTextToClipboard(text);
    if (!copied) return;
    setCopiedKey(key);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedKey(null), 2000);
  }

  function renderCopyBadge(key: CopyKey) {
    if (copiedKey !== key) return null;
    return (
      <span
        role="status"
        className="rounded-full border border-emerald-400/50 px-2.5 py-0.5 text-xs font-semibold text-emerald-300"
      >
        Copied!
      </span>
    );
  }

  const secondaryButtonClass =
    "prep-btn inline-flex items-center rounded-lg border border-border bg-background/60 px-3.5 py-2 text-sm font-semibold text-foreground hover:border-accent hover:text-accent";
  const primaryButtonClass =
    "prep-btn inline-flex items-center rounded-lg border border-accent bg-accent px-3.5 py-2 text-sm font-semibold text-slate-900 hover:border-accent-hover hover:bg-accent-hover";

  const inputClass =
    "rounded-lg border border-border bg-background px-3 py-2 text-base text-foreground transition-colors placeholder:text-muted/60 focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 focus-visible:ring-offset-1 focus-visible:ring-offset-background";
  const labelClass = "grid gap-1.5 text-xs font-medium text-muted";

  const codewordDisplay = safeWordData.codeword.trim() || "____________________";
  const primaryDisplay =
    safeWordData.primaryName.trim() || safeWordData.primaryPhone.trim()
      ? `${safeWordData.primaryName.trim() || "Primary contact"}: ${
          safeWordData.primaryPhone.trim() || "________________"
        }`
      : "Primary contact: ________________________";
  const backupDisplay =
    safeWordData.backupName.trim() || safeWordData.backupPhone.trim()
      ? `${safeWordData.backupName.trim() || "Backup contact"}: ${
          safeWordData.backupPhone.trim() || "________________"
        }`
      : "Backup contact: _________________________";

  return (
    <div className="space-y-6">
      <TemplateCard
        id="template-safeword"
        title="Family & Team Safe-Word Card"
        description="A printable wallet / fridge card. Fill in the blanks below — the paper preview updates live."
        highlighted={highlightedTemplateId === "safeword"}
      >
        <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-emerald-300">
          <svg
            className="h-3.5 w-3.5 shrink-0"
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
          Typed details stay in your browser memory only and are never sent anywhere.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label htmlFor="safeword-codeword" className={`${labelClass} sm:col-span-2`}>
            Safe-word
            <input
              id="safeword-codeword"
              type="text"
              value={safeWordData.codeword}
              onChange={(event) =>
                setSafeWordData((prev) => ({ ...prev, codeword: event.target.value }))
              }
              placeholder="e.g. Pancake Rocket"
              autoComplete="off"
              spellCheck={false}
              className={inputClass}
            />
          </label>
          <label htmlFor="safeword-primary-name" className={labelClass}>
            Primary Contact Name
            <input
              id="safeword-primary-name"
              type="text"
              value={safeWordData.primaryName}
              onChange={(event) =>
                setSafeWordData((prev) => ({ ...prev, primaryName: event.target.value }))
              }
              placeholder="e.g. Alex"
              autoComplete="off"
              spellCheck={false}
              className={inputClass}
            />
          </label>
          <label htmlFor="safeword-primary-phone" className={labelClass}>
            Primary Contact Phone
            <input
              id="safeword-primary-phone"
              type="tel"
              value={safeWordData.primaryPhone}
              onChange={(event) =>
                setSafeWordData((prev) => ({ ...prev, primaryPhone: event.target.value }))
              }
              placeholder="e.g. 0400 123 456"
              autoComplete="off"
              spellCheck={false}
              className={inputClass}
            />
          </label>
          <label htmlFor="safeword-backup-name" className={labelClass}>
            Backup Contact Name
            <input
              id="safeword-backup-name"
              type="text"
              value={safeWordData.backupName}
              onChange={(event) =>
                setSafeWordData((prev) => ({ ...prev, backupName: event.target.value }))
              }
              placeholder="e.g. Sam"
              autoComplete="off"
              spellCheck={false}
              className={inputClass}
            />
          </label>
          <label htmlFor="safeword-backup-phone" className={labelClass}>
            Backup Contact Phone
            <input
              id="safeword-backup-phone"
              type="tel"
              value={safeWordData.backupPhone}
              onChange={(event) =>
                setSafeWordData((prev) => ({ ...prev, backupPhone: event.target.value }))
              }
              placeholder="e.g. 0400 654 321"
              autoComplete="off"
              spellCheck={false}
              className={inputClass}
            />
          </label>
        </div>

        <div className="prep-paper-mat mt-5 rounded-xl p-4 sm:p-5">
          <div
            aria-live="polite"
            className="prep-paper-card rounded-lg border-2 border-dashed border-slate-300 p-4 text-xs leading-relaxed sm:p-5"
          >
            <p className="text-sm font-extrabold tracking-wide text-slate-900">
              FAMILY &amp; TEAM SAFE-WORD CARD
            </p>
            <p className="text-[11px] text-slate-500">
              Keep on the fridge or in your wallet — preparingforai.net/prep
            </p>
            <hr className="my-3 border-t-2 border-slate-900" />
            <p className="prep-mono break-words rounded-md border border-amber-300 bg-amber-100 px-3 py-2 text-sm font-bold text-slate-900">
              OUR SAFE-WORD: {codewordDisplay}
            </p>
            <p className="mt-3 font-bold text-slate-900">
              IF YOU GET AN URGENT CALL ASKING FOR MONEY, GIFT CARDS, OR LOGIN CODES:
            </p>
            <ol className="mt-1.5 list-decimal space-y-1 pl-4 marker:font-bold marker:text-slate-900">
              <li className="pl-1">
                <strong className="font-bold text-slate-900">STOP</strong> — Caller ID can be faked and voices can be cloned with AI.
              </li>
              <li className="pl-1">
                <strong className="font-bold text-slate-900">ASK</strong> — &quot;What is our safe-word?&quot; (Never hint at it.)
              </li>
              <li className="pl-1">
                <strong className="font-bold text-slate-900">HANG UP</strong> — If they make excuses or rush you, hang up immediately.
              </li>
              <li className="pl-1">
                <strong className="font-bold text-slate-900">CALL BACK</strong> — Dial one of the saved numbers below to verify:
              </li>
            </ol>
            <ul className="mt-1 list-disc space-y-0.5 break-words pl-6 font-medium text-slate-800">
              <li>{primaryDisplay}</li>
              <li>{backupDisplay}</li>
            </ul>
            <p className="mt-3 text-[11px] italic text-slate-600">
              Real family members and real banks will NEVER be angry if you hang up and call them back.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => handleCopy("safeword", safeWordMarkdown)}
            className={secondaryButtonClass}
          >
            Copy Text
          </button>
          <button
            type="button"
            onClick={() =>
              onOpenPrint({
                kind: "safeword",
                title: "Family & Team Safe-Word Card",
                subtitle: "Keep on the fridge or in your wallet",
                markdown: safeWordMarkdown,
                safeWordData,
              })
            }
            className={primaryButtonClass}
          >
            Print / Save PDF
          </button>
          {renderCopyBadge("safeword")}
        </div>
      </TemplateCard>

      <TemplateCard
        id="template-wire-sop"
        title="Small Business Wire & Vendor Change SOP"
        description="One page of out-of-band verification policy. Print it, sign it, and pin it next to whoever pays the invoices."
        highlighted={highlightedTemplateId === "wire-sop"}
      >
        <div className="prep-paper-mat mt-4 rounded-xl p-4 sm:p-5">
          <pre className="prep-paper-card prep-mono max-h-56 overflow-y-auto whitespace-pre-wrap rounded-lg border border-black/5 p-4 text-[11px] leading-relaxed">
            {WIRE_SOP_TEXT}
          </pre>
        </div>
        <p className="mt-2 text-xs text-muted">
          Scroll to read the full policy — Copy Text and Print / Save PDF include the complete 1-page SOP.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => handleCopy("wire-sop", WIRE_SOP_TEXT)}
            className={secondaryButtonClass}
          >
            Copy Text
          </button>
          <button
            type="button"
            onClick={() =>
              onOpenPrint({
                kind: "wire-sop",
                title: "Small Business Wire & Vendor Change SOP",
                subtitle: "Out-of-band payment & vendor change verification policy",
                markdown: WIRE_SOP_TEXT,
              })
            }
            className={primaryButtonClass}
          >
            Print / Save PDF
          </button>
          {renderCopyBadge("wire-sop")}
        </div>
      </TemplateCard>

      <TemplateCard
        id="template-voicemail"
        title="Voicemail Reset Script"
        description="AI voice cloning needs only 3–10 seconds of clean audio. Switch your personal greeting to the carrier default or a neutral script."
        highlighted={highlightedTemplateId === "voicemail"}
      >
        <div className="prep-paper-mat mt-4 rounded-xl p-4 sm:p-5">
          <pre className="prep-paper-card prep-mono max-h-56 overflow-y-auto whitespace-pre-wrap rounded-lg border border-black/5 p-4 text-[11px] leading-relaxed">
            {VOICEMAIL_SCRIPT_TEXT}
          </pre>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => handleCopy("voicemail", VOICEMAIL_SCRIPT_TEXT)}
            className={secondaryButtonClass}
          >
            Copy Text
          </button>
          <button
            type="button"
            onClick={() =>
              onOpenPrint({
                kind: "voicemail",
                title: "Voicemail Reset Script",
                subtitle: "Switch to the carrier default or a neutral greeting",
                markdown: VOICEMAIL_SCRIPT_TEXT,
              })
            }
            className={primaryButtonClass}
          >
            Print / Save PDF
          </button>
          {renderCopyBadge("voicemail")}
        </div>
      </TemplateCard>

      <TemplateCard
        id="template-checklist-export"
        title="Your Custom Checklist Export"
        description="A live reflection of your Prep Kit checklist — what is done and what is left — ready to copy as Markdown or print."
        highlighted={highlightedTemplateId === "checklist-export"}
      >
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="prep-tabular text-sm font-bold text-foreground">
            {doneCount} of {CHECKLIST_ITEMS.length} completed
          </span>
          <div
            aria-hidden="true"
            className="h-2.5 min-w-32 flex-1 overflow-hidden rounded-full bg-border"
          >
            <div
              className="h-full rounded-full bg-accent transition-all duration-300"
              style={{ width: `${(doneCount / CHECKLIST_ITEMS.length) * 100}%` }}
            />
          </div>
        </div>
        <div className="prep-paper-mat mt-4 rounded-xl p-4 sm:p-5">
          <pre className="prep-paper-card prep-mono max-h-56 overflow-y-auto whitespace-pre-wrap rounded-lg border border-black/5 p-4 text-[11px] leading-relaxed">
            {checklistMarkdown}
          </pre>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => handleCopy("checklist", checklistMarkdown)}
            className={secondaryButtonClass}
          >
            Copy Markdown
          </button>
          <button
            type="button"
            onClick={() =>
              onOpenPrint({
                kind: "checklist",
                title: "AI-Era Security Prep Checklist",
                subtitle: `${doneCount} of ${CHECKLIST_ITEMS.length} completed — preparingforai.net/prep`,
                markdown: checklistMarkdown,
                checklistItems,
              })
            }
            className={primaryButtonClass}
          >
            Print / Save PDF
          </button>
          {renderCopyBadge("checklist")}
        </div>
      </TemplateCard>
    </div>
  );
}
