"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { PrintPayload } from "../../lib/prep-kit";

export interface PrintPreviewModalProps {
  payload: PrintPayload | null;
  onClose: () => void;
}

function SafeWordSheet({ payload }: { payload: PrintPayload }) {
  const data = payload.safeWordData;
  const codeword = data?.codeword.trim() || "____________________________";

  const renderContact = (name?: string, phone?: string, fallback = "____________________________") => {
    const trimmedName = name?.trim() ?? "";
    const trimmedPhone = phone?.trim() ?? "";
    if (!trimmedName && !trimmedPhone) return fallback;
    return `${trimmedName || "________________"}: ${trimmedPhone || "________________"}`;
  };

  const steps = [
    {
      label: "STOP",
      text: "Caller ID can be faked and voices can be cloned with AI.",
    },
    {
      label: "ASK",
      text: "“What is our safe-word?” Never hint at it or give them a hint.",
    },
    {
      label: "HANG UP",
      text: "If they make excuses or rush you, hang up immediately.",
    },
    {
      label: "CALL BACK",
      text: "Dial one of the saved numbers below to verify.",
    },
  ];

  return (
    <div className="relative rounded-lg border-2 border-dashed border-slate-500 p-5 sm:p-7">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="absolute -top-3 right-5 h-6 w-6 rounded-full bg-white text-slate-500"
      >
        <circle cx="6" cy="6" r="3" />
        <path d="M8.12 8.12 12 12" />
        <path d="M20 4 8.12 15.88" />
        <circle cx="6" cy="18" r="3" />
        <path d="M14.8 14.8 20 20" />
      </svg>
      <p className="text-center text-[11px] font-bold uppercase tracking-widest text-slate-500">
        Wallet / Fridge Card · Cut along the dashed line
      </p>
      <h2
        id="prep-print-title"
        className="mt-2 text-center text-2xl font-extrabold tracking-tight text-black"
      >
        Family &amp; Team Safe-Word Card
      </h2>

      <div className="mt-4 rounded-md border-2 border-black bg-slate-100 px-4 py-3 text-center">
        <p className="text-[11px] font-bold uppercase tracking-widest text-slate-600">
          Our safe-word
        </p>
        <p className="mt-0.5 break-words text-2xl font-extrabold tracking-wide text-black">
          {codeword}
        </p>
      </div>

      <p className="mt-4 text-sm font-medium text-slate-800">
        If you get an urgent call asking for money, gift cards, or login codes:
      </p>
      <ol className="mt-2 grid gap-2.5 sm:grid-cols-2">
        {steps.map((step, index) => (
          <li key={step.label} className="flex gap-2 text-sm leading-snug text-slate-900">
            <span className="font-extrabold text-black">{index + 1}.</span>
            <span>
              <strong className="font-extrabold text-black">{step.label}</strong> — {step.text}
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-4 space-y-3 border-t border-slate-300 pt-4 text-sm text-black">
        <p>
          <span className="font-bold">Primary contact:</span>{" "}
          <span className="font-semibold">
            {renderContact(data?.primaryName, data?.primaryPhone)}
          </span>
        </p>
        <p>
          <span className="font-bold">Backup contact:</span>{" "}
          <span className="font-semibold">
            {renderContact(data?.backupName, data?.backupPhone)}
          </span>
        </p>
      </div>

      <p className="mt-4 border-t border-slate-300 pt-3 text-center text-xs italic text-slate-700">
        Real family members and real banks will NEVER be angry if you hang up and call back.
        <br />
        preparingforai.net/prep
      </p>
    </div>
  );
}

function ChecklistSheet({ payload }: { payload: PrintPayload }) {
  return (
    <>
      <h2 id="prep-print-title" className="text-2xl font-bold tracking-tight text-black">
        {payload.title}
      </h2>
      <p className="mt-1 text-sm text-slate-600">{payload.subtitle}</p>
      <hr className="my-4 border-t-2 border-black" />
      {payload.checklistItems ? (
        <div className="space-y-5">
          {payload.checklistItems.map((group) => (
            <section key={group.priorityLabel}>
              <h3 className="text-base font-bold text-black">{group.priorityLabel}</h3>
              <ul className="mt-2 space-y-2.5">
                {group.items.map((item) => (
                  <li key={item.title} className="flex items-start gap-2.5 text-sm">
                    <span className="mt-0.5 shrink-0 font-mono text-sm font-bold text-black">
                      {item.checked ? "[x]" : "[ ]"}
                    </span>
                    <div>
                      <p
                        className={`font-semibold leading-snug ${
                          item.checked ? "text-slate-500 line-through" : "text-black"
                        }`}
                      >
                        {item.title}
                        <span className="ml-1.5 font-normal text-slate-600 no-underline">
                          (~{item.minutes} min)
                        </span>
                      </p>
                      <p className="mt-0.5 leading-relaxed text-slate-700">{item.summary}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <FormattedText text={payload.markdown} />
      )}
      <p className="mt-6 border-t border-slate-300 pt-3 text-xs text-slate-600">
        Source: https://preparingforai.net/prep
      </p>
    </>
  );
}

function FormattedText({ text }: { text: string }) {
  return (
    <div className="text-sm leading-relaxed text-slate-900">
      {text.split("\n").map((line, index) => {
        const cleanLine = line.replace(/\*\*(.*?)\*\*/g, "$1");
        if (cleanLine.startsWith("# ")) {
          return (
            <h3 key={index} className="mt-4 text-lg font-bold text-black">
              {cleanLine.slice(2)}
            </h3>
          );
        }
        if (cleanLine.startsWith("## ")) {
          return (
            <h4 key={index} className="mt-4 text-base font-bold text-black">
              {cleanLine.slice(3)}
            </h4>
          );
        }
        if (cleanLine.trim() === "") {
          return <div key={index} className="h-2" />;
        }
        return (
          <p key={index} className="whitespace-pre-wrap">
            {cleanLine}
          </p>
        );
      })}
    </div>
  );
}

function TextSheet({ payload }: { payload: PrintPayload }) {
  return (
    <>
      <h2 id="prep-print-title" className="text-2xl font-bold tracking-tight text-black">
        {payload.title}
      </h2>
      <p className="mt-1 text-sm text-slate-600">{payload.subtitle}</p>
      <hr className="my-4 border-t-2 border-black" />
      <FormattedText text={payload.markdown} />
    </>
  );
}

export default function PrintPreviewModal({ payload, onClose }: PrintPreviewModalProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isOpen = payload !== null;
  const copied = payload !== null && copiedKey === payload.markdown;

  useEffect(() => {
    if (!isOpen) return;
    const root = document.documentElement;
    root.classList.add("prep-print-modal-open");
    dialogRef.current?.focus();
    return () => {
      root.classList.remove("prep-print-modal-open");
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  if (!payload || typeof document === "undefined") return null;

  const handleCopy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      const targetText = payload.markdown;
      navigator.clipboard
        .writeText(targetText)
        .then(() => {
          setCopiedKey(targetText);
          if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
          copyTimerRef.current = setTimeout(() => setCopiedKey(null), 2000);
        })
        .catch(() => {});
    }
  };

  return createPortal(
    <div
      className="prep-print-portal overscroll-contain fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/80 p-4 sm:p-8"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="prep-print-title"
        tabIndex={-1}
        className="prep-modal-enter w-full max-w-3xl outline-none"
      >
        <div className="no-print mb-4 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleCopy}
            aria-live="polite"
            className="prep-btn min-w-28 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-semibold text-foreground transition-colors hover:border-accent hover:text-accent"
          >
            {copied ? "Copied!" : "Copy Text"}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="prep-btn rounded-lg bg-accent px-3.5 py-2 text-sm font-semibold text-slate-900 transition-colors hover:bg-accent-hover"
          >
            Print / Save PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            className="prep-btn rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-semibold text-foreground transition-colors hover:border-accent hover:text-accent"
          >
            Close (Esc)
          </button>
        </div>

        <div className="prep-print-sheet prep-paper-card rounded-xl p-6 text-slate-900 sm:p-10">
          {payload.kind === "safeword" ? (
            <SafeWordSheet payload={payload} />
          ) : payload.kind === "checklist" ? (
            <ChecklistSheet payload={payload} />
          ) : (
            <TextSheet payload={payload} />
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
