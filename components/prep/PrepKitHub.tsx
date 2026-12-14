"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import EmailSpoofChecker from "@/components/prep/EmailSpoofChecker";
import PrepChecklist from "@/components/prep/PrepChecklist";
import PrepGuides from "@/components/prep/PrepGuides";
import PrepTemplates from "@/components/prep/PrepTemplates";
import PrepTriage from "@/components/prep/PrepTriage";
import PrintPreviewModal from "@/components/prep/PrintPreviewModal";
import {
  CHECKLIST_ITEMS,
  PREP_STORAGE_KEY,
  clearPrepState,
  loadPrepState,
  savePrepState,
  type PlatformId,
  type PrepPersistedState,
  type PrepTabId,
  type PrintPayload,
  type TemplateId,
  type TriageAnswerValue,
} from "@/lib/prep-kit";

const TABS: Array<{ id: PrepTabId; label: string; shortLabel: string }> = [
  { id: "checklist", label: "Checklist", shortLabel: "Checklist" },
  { id: "triage", label: "60-Sec Check", shortLabel: "60-Sec" },
  { id: "guides", label: "Click-Path Guides", shortLabel: "Guides" },
  { id: "templates", label: "Templates", shortLabel: "Templates" },
  { id: "email-check", label: "Email Spoof Check", shortLabel: "Email" },
];

const VALID_TABS = new Set<PrepTabId>(TABS.map((t) => t.id));

const EMPTY_STATE: PrepPersistedState = { checkedIds: [], triageAnswers: {} };
const storeListeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedState: PrepPersistedState = EMPTY_STATE;

function emitStoreChange() {
  cachedRaw = undefined;
  for (const listener of storeListeners) listener();
}

function subscribePrepStore(listener: () => void) {
  storeListeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === PREP_STORAGE_KEY) {
      cachedRaw = undefined;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    storeListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getPrepStoreSnapshot(): PrepPersistedState {
  if (typeof window === "undefined") return EMPTY_STATE;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(PREP_STORAGE_KEY);
  } catch {
    return cachedState;
  }
  if (raw === cachedRaw) return cachedState;
  cachedRaw = raw;
  cachedState = loadPrepState();
  return cachedState;
}

function getPrepStoreServerSnapshot(): PrepPersistedState {
  return EMPTY_STATE;
}

function subscribeHash(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

function getHashTabSnapshot(): PrepTabId {
  if (typeof window === "undefined") return "checklist";
  const raw = window.location.hash.replace(/^#/, "") as PrepTabId;
  return VALID_TABS.has(raw) ? raw : "checklist";
}

function getHashTabServerSnapshot(): PrepTabId {
  return "checklist";
}

function TabIcon({ id }: { id: PrepTabId }) {
  switch (id) {
    case "checklist":
      return (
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
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <path d="M8.5 12.5l2.3 2.3 4.7-5.1" />
        </svg>
      );
    case "triage":
      return (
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
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case "guides":
      return (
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
          <circle cx="8" cy="15" r="4" />
          <path d="M10.85 12.15L19 4" />
          <path d="M18 5l2 2" />
        </svg>
      );
    case "templates":
      return (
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
          <path d="M6 9V4h12v5" />
          <rect x="6" y="14" width="12" height="6" rx="1" />
          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
        </svg>
      );
    case "email-check":
      return (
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
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 7l9 6 9-6" />
        </svg>
      );
  }
}

function ReadinessGauge({
  completed,
  total,
}: {
  completed: number;
  total: number;
}) {
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;
  const allDone = completed === total && total > 0;

  return (
    <div
      className="flex items-center gap-3.5 rounded-xl border border-white/10 bg-background/55 px-4 py-3 sm:flex-col sm:items-center sm:gap-1.5 sm:px-5 sm:py-4"
      aria-label={`Readiness progress: ${completed} of ${total} items completed (${pct}%)`}
    >
      <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
        <svg
          className="h-20 w-20 -rotate-90"
          viewBox="0 0 84 84"
          aria-hidden="true"
        >
          <circle
            cx="42"
            cy="42"
            r={radius}
            fill="none"
            stroke="oklch(0.36 0.035 257 / 0.55)"
            strokeWidth="6"
          />
          <circle
            cx="42"
            cy="42"
            r={radius}
            fill="none"
            stroke={allDone ? "#34d399" : "var(--color-accent)"}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="prep-ring-progress"
          />
        </svg>
        <span className="prep-mono absolute text-base font-semibold text-foreground">
          {pct}%
        </span>
      </div>
      <div className="min-w-0 sm:text-center">
        <p className="prep-mono text-xs font-medium text-foreground">
          {completed} / {total} done
        </p>
        <p className="mt-0.5 text-[11px] text-muted">
          {allDone
            ? "Fully hardened"
            : completed === 0
              ? "Ready to start"
              : "Saved in browser"}
        </p>
      </div>
    </div>
  );
}

export default function PrepKitHub() {
  const persisted = useSyncExternalStore(
    subscribePrepStore,
    getPrepStoreSnapshot,
    getPrepStoreServerSnapshot,
  );
  const hashTab = useSyncExternalStore(
    subscribeHash,
    getHashTabSnapshot,
    getHashTabServerSnapshot,
  );
  const [tabOverride, setTabOverride] = useState<PrepTabId | null>(null);
  const activeTab = tabOverride ?? hashTab;

  const { checkedIds, triageAnswers } = persisted;

  const [activePlatform, setActivePlatform] = useState<PlatformId>("google");
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(
    null,
  );
  const [highlightedTemplateId, setHighlightedTemplateId] =
    useState<TemplateId | null>(null);
  const [printPayload, setPrintPayload] = useState<PrintPayload | null>(null);

  const [resetOpen, setResetOpen] = useState(false);
  const resetContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onHashChange = () => setTabOverride(null);
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    if (!resetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setResetOpen(false);
    };
    const onMouseDown = (e: MouseEvent) => {
      if (
        resetContainerRef.current &&
        !resetContainerRef.current.contains(e.target as Node)
      ) {
        setResetOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [resetOpen]);

  useEffect(() => {
    if (!highlightedItemId) return;
    const timer = setTimeout(() => setHighlightedItemId(null), 4500);
    return () => clearTimeout(timer);
  }, [highlightedItemId]);

  useEffect(() => {
    if (!highlightedTemplateId) return;
    const timer = setTimeout(() => setHighlightedTemplateId(null), 4500);
    return () => clearTimeout(timer);
  }, [highlightedTemplateId]);

  const selectTab = useCallback((tab: PrepTabId) => {
    setTabOverride(tab);
    if (typeof window !== "undefined") {
      const url = `${window.location.pathname}${window.location.search}#${tab}`;
      window.history.replaceState(null, "", url);
    }
  }, []);

  const handleToggleItem = useCallback((id: string) => {
    const current = getPrepStoreSnapshot();
    const nextChecked = current.checkedIds.includes(id)
      ? current.checkedIds.filter((item) => item !== id)
      : [...current.checkedIds, id];
    savePrepState({ ...current, checkedIds: nextChecked });
    emitStoreChange();
  }, []);

  const handleTriageAnswer = useCallback(
    (questionId: string, value: TriageAnswerValue) => {
      const current = getPrepStoreSnapshot();
      savePrepState({
        ...current,
        triageAnswers: { ...current.triageAnswers, [questionId]: value },
      });
      emitStoreChange();
    },
    [],
  );

  const handleResetTriage = useCallback(() => {
    const current = getPrepStoreSnapshot();
    savePrepState({ ...current, triageAnswers: {} });
    emitStoreChange();
  }, []);

  const handleResetAll = useCallback(() => {
    clearPrepState();
    emitStoreChange();
    setResetOpen(false);
  }, []);

  const handleJumpToChecklistItem = useCallback(
    (itemId: string) => {
      setHighlightedItemId(itemId);
      selectTab("checklist");
    },
    [selectTab],
  );

  const handleJumpToGuide = useCallback(
    (platformId: PlatformId) => {
      setActivePlatform(platformId);
      selectTab("guides");
    },
    [selectTab],
  );

  const handleJumpToTemplate = useCallback(
    (templateId: TemplateId) => {
      setHighlightedTemplateId(templateId);
      selectTab("templates");
    },
    [selectTab],
  );

  const handleJumpToEmailCheck = useCallback(() => {
    selectTab("email-check");
  }, [selectTab]);

  const hasSavedProgress =
    checkedIds.length > 0 || Object.keys(triageAnswers).length > 0;

  return (
    <div className="flex flex-col gap-7">
      {/* Civic Field-Manual Hero */}
      <header className="prep-hero-surface rounded-2xl p-6 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-accent">
              <svg
                className="h-4 w-4 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3l7 3v5c0 4.97-3.05 9.18-7 10-3.95-.82-7-5.03-7-10V6l7-3z" />
                <path d="M9.5 12.2l1.8 1.8 3.7-4" />
              </svg>
              <span className="prep-mono tracking-wide">
                Public-Service Field Manual
              </span>
            </div>

            <h1 className="prep-display mt-2.5 font-bold text-foreground">
              AI-Era Security Prep Kit
            </h1>

            <p className="mt-2.5 max-w-[56ch] text-sm leading-relaxed text-muted sm:text-[15px]">
              Calm, practical defenses against AI voice cloning, real-time
              phishing, and business email spoofing — built for individuals,
              older parents, and small teams.
            </p>
          </div>

          <ReadinessGauge
            completed={checkedIds.length}
            total={CHECKLIST_ITEMS.length}
          />
        </div>

        {/* Radical Transparency & Trust Strip */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 border-t border-white/10 pt-4 text-xs text-muted">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
              <span
                className="h-2 w-2 rounded-full bg-emerald-400"
                aria-hidden="true"
              />
              Free public-service guide
            </span>
            <span aria-hidden="true" className="text-border">
              ·
            </span>
            <span>Zero logins</span>
            <span aria-hidden="true" className="text-border">
              ·
            </span>
            <span>No ads or tracking</span>
            <span aria-hidden="true" className="text-border">
              ·
            </span>
            <span>Saved locally</span>
          </div>

          <div ref={resetContainerRef} className="relative">
            <button
              type="button"
              onClick={() => setResetOpen((open) => !open)}
              disabled={!hasSavedProgress}
              className="prep-btn rounded-lg border border-border/90 bg-background/60 px-3 py-1.5 text-xs font-medium text-muted hover:border-accent/60 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              Reset progress
            </button>

            {resetOpen && (
              <div
                role="dialog"
                aria-label="Confirm progress reset"
                className="prep-popover-enter absolute right-0 top-full z-30 mt-2 w-68 rounded-xl border border-border bg-background/95 p-4 shadow-2xl"
              >
                <p className="text-xs font-semibold text-foreground">
                  Clear all local progress?
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Resets your{" "}
                  <span className="prep-tabular font-medium text-foreground">
                    {checkedIds.length}
                  </span>{" "}
                  checked checklist{" "}
                  {checkedIds.length === 1 ? "item" : "items"} and 60-sec check
                  answers in this browser.
                </p>
                <div className="mt-3.5 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setResetOpen(false)}
                    className="prep-btn rounded-lg border border-border px-3 py-1.5 text-xs text-muted hover:text-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="prep-btn rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-400"
                  >
                    Yes, reset
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Frosted Sticky 5-Tab Navigation Dock */}
      <nav
        aria-label="Prep Kit sections"
        className="prep-glass-dock sticky top-3 z-20 rounded-xl p-1.5"
      >
        <div
          role="tablist"
          aria-label="Prep Kit sections"
          className="prep-scroll-row flex items-center gap-1 overflow-x-auto sm:justify-between sm:overflow-visible"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`prep-panel-${tab.id}`}
                id={`prep-tab-${tab.id}`}
                onClick={() => selectTab(tab.id)}
                className={`prep-btn flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2.5 text-xs font-semibold sm:flex-1 sm:px-2.5 sm:py-2 sm:text-[13px] ${
                  isActive
                    ? "bg-accent text-slate-950 shadow-sm"
                    : "text-muted hover:bg-white/5 hover:text-foreground"
                }`}
              >
                <TabIcon id={tab.id} />
                <span className="hidden md:inline">{tab.label}</span>
                <span className="md:hidden">{tab.shortLabel}</span>
                {tab.id === "checklist" && checkedIds.length > 0 && (
                  <span
                    className={`prep-mono rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                      isActive
                        ? "bg-slate-950/20 text-slate-950"
                        : "bg-background/90 text-accent"
                    }`}
                  >
                    {checkedIds.length}/{CHECKLIST_ITEMS.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Active Tab Panel (compositor-only entrance keyed by activeTab) */}
      <section
        key={activeTab}
        role="tabpanel"
        id={`prep-panel-${activeTab}`}
        aria-labelledby={`prep-tab-${activeTab}`}
        className="prep-panel-enter scroll-mt-24"
      >
        {activeTab === "checklist" && (
          <PrepChecklist
            checkedIds={checkedIds}
            highlightedItemId={highlightedItemId}
            onToggleItem={handleToggleItem}
            onOpenTriage={() => selectTab("triage")}
            onJumpToGuide={handleJumpToGuide}
            onJumpToTemplate={handleJumpToTemplate}
            onJumpToEmailCheck={handleJumpToEmailCheck}
            onOpenPrint={setPrintPayload}
          />
        )}

        {activeTab === "triage" && (
          <PrepTriage
            answers={triageAnswers}
            onAnswer={handleTriageAnswer}
            onResetAnswers={handleResetTriage}
            onJumpToChecklistItem={handleJumpToChecklistItem}
            onJumpToGuide={handleJumpToGuide}
            onJumpToTemplate={handleJumpToTemplate}
            onJumpToEmailCheck={handleJumpToEmailCheck}
          />
        )}

        {activeTab === "guides" && (
          <PrepGuides
            activePlatform={activePlatform}
            onSelectPlatform={setActivePlatform}
            onJumpToEmailCheck={handleJumpToEmailCheck}
          />
        )}

        {activeTab === "templates" && (
          <PrepTemplates
            checkedIds={checkedIds}
            highlightedTemplateId={highlightedTemplateId}
            onOpenPrint={setPrintPayload}
          />
        )}

        {activeTab === "email-check" && <EmailSpoofChecker />}
      </section>

      {/* Subtle podcast tie-in footer */}
      <aside className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-surface/40 px-4 py-3.5 text-xs leading-relaxed text-muted">
        <p className="max-w-[65ch]">
          Published as a free public-service resource by{" "}
          <Link
            href="/"
            className="font-medium text-foreground hover:text-accent"
          >
            Preparing for AI
          </Link>
          . Want the deeper story on how AI is changing cyber threats and scams?
          Listen to{" "}
          <Link
            href="/episodes/s4-2026-10-26-cybersecurity-chernobyl-how-ai-broke-php-w"
            className="text-accent underline underline-offset-2 hover:text-accent-hover"
          >
            Cybersecurity Chernobyl
          </Link>{" "}
          and{" "}
          <Link
            href="/episodes/s2-2024-12-17-voice-cloning-artists-against-ai-ai-jesus"
            className="text-accent underline underline-offset-2 hover:text-accent-hover"
          >
            Voice Cloning
          </Link>
          .
        </p>
      </aside>

      <PrintPreviewModal
        payload={printPayload}
        onClose={() => setPrintPayload(null)}
      />
    </div>
  );
}
