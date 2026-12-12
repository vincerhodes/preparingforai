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
  { id: "email-check", label: "Email Spoof Check", shortLabel: "Email Check" },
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

  // Sync browser back/forward hash navigation back to hashTab
  useEffect(() => {
    const onHashChange = () => setTabOverride(null);
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  // Dismiss reset popover on Escape or click-outside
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

  // Clear temporary cross-tab highlight rings after a few seconds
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
    <div className="flex flex-col gap-6">
      <header className="space-y-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
            Public-Service Toolkit
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            AI-Era Security Prep Kit
          </h1>
          <p className="mt-2 leading-relaxed text-muted">
            Practical, calm steps to protect yourself, older relatives, and your
            small business against AI voice cloning, real-time phishing, and
            automated account takeovers.
          </p>
        </div>

        {/* Radical Transparency & Trust Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface/80 px-4 py-3 text-xs text-muted">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
              <span
                className="h-2 w-2 rounded-full bg-emerald-400"
                aria-hidden="true"
              />
              Free public-service guide
            </span>
            <span aria-hidden="true">·</span>
            <span>Zero logins</span>
            <span aria-hidden="true">·</span>
            <span>No tracking, ads, or affiliate links</span>
            <span aria-hidden="true">·</span>
            <span>Progress stays in your browser</span>
          </div>

          <div ref={resetContainerRef} className="relative">
            <button
              type="button"
              onClick={() => setResetOpen((open) => !open)}
              disabled={!hasSavedProgress}
              className="rounded-md border border-border px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:border-accent/60 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              Reset progress
            </button>

            {resetOpen && (
              <div
                role="dialog"
                aria-label="Confirm progress reset"
                className="absolute right-0 top-full z-30 mt-2 w-64 rounded-xl border border-border bg-background p-3.5 shadow-xl"
              >
                <p className="text-xs font-semibold text-foreground">
                  Clear all local progress?
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Resets your {checkedIds.length} checked checklist{" "}
                  {checkedIds.length === 1 ? "item" : "items"} and 60-sec check
                  answers in this browser.
                </p>
                <div className="mt-3 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setResetOpen(false)}
                    className="rounded-md border border-border px-2.5 py-1 text-xs text-muted hover:text-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="rounded-md bg-rose-500/90 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-500"
                  >
                    Yes, reset
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 5-Tab Workspace Navigation */}
      <div
        role="tablist"
        aria-label="Prep Kit sections"
        className="flex flex-wrap gap-1.5 rounded-xl border border-border bg-surface p-1.5"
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
              className={`flex-1 rounded-lg px-3 py-2 text-center text-xs font-semibold transition-colors sm:text-sm ${
                isActive
                  ? "bg-accent text-slate-950 shadow-sm"
                  : "text-muted hover:bg-background/60 hover:text-foreground"
              }`}
            >
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.shortLabel}</span>
              {tab.id === "checklist" && checkedIds.length > 0 && (
                <span
                  className={`ml-1.5 inline-block rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    isActive
                      ? "bg-slate-950/20 text-slate-950"
                      : "bg-background text-accent"
                  }`}
                >
                  {checkedIds.length}/{CHECKLIST_ITEMS.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Tab Panel */}
      <section
        role="tabpanel"
        id={`prep-panel-${activeTab}`}
        aria-labelledby={`prep-tab-${activeTab}`}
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
      <aside className="rounded-xl border border-border/70 bg-surface/40 px-4 py-3.5 text-xs leading-relaxed text-muted">
        Published as a free resource by{" "}
        <Link href="/" className="font-medium text-foreground hover:text-accent">
          Preparing for AI
        </Link>
        . Want the deeper background on how AI is reshaping cybersecurity and
        scams? Browse our episodes on{" "}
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
      </aside>

      <PrintPreviewModal
        payload={printPayload}
        onClose={() => setPrintPayload(null)}
      />
    </div>
  );
}
