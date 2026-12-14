"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AUDIENCE_LABELS,
  CHECKLIST_ITEMS,
  PRIORITY_META,
  SPRINT_LABELS,
  buildChecklistExportMarkdown,
} from "../../lib/prep-kit";
import type {
  Audience,
  ChecklistItem,
  PlatformId,
  PriorityLevel,
  PrintPayload,
  Sprint,
  TemplateId,
} from "../../lib/prep-kit";

export interface PrepChecklistProps {
  checkedIds: string[];
  highlightedItemId: string | null;
  onToggleItem: (id: string) => void;
  onOpenTriage: () => void;
  onJumpToGuide: (platformId: PlatformId) => void;
  onJumpToTemplate: (templateId: TemplateId) => void;
  onJumpToEmailCheck: () => void;
  onOpenPrint: (payload: PrintPayload) => void;
}

const PRIORITY_BADGE_STYLES: Record<PriorityLevel, string> = {
  p1: "border-accent/40 bg-accent/10 text-accent",
  p2: "border-sky-400/30 bg-sky-400/10 text-sky-300",
  p3: "border-border bg-background/60 text-muted",
};

function FilterPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`prep-btn rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "border-accent bg-accent font-semibold text-slate-900"
          : "border-border bg-surface text-muted hover:border-accent/60 hover:text-accent"
      }`}
    >
      {children}
    </button>
  );
}

interface ChecklistCardProps {
  item: ChecklistItem;
  checked: boolean;
  expanded: boolean;
  highlighted: boolean;
  itemRef: (node: HTMLLIElement | null) => void;
  onToggle: () => void;
  onToggleExpand: () => void;
  onJumpToGuide: (platformId: PlatformId) => void;
  onJumpToTemplate: (templateId: TemplateId) => void;
  onJumpToEmailCheck: () => void;
}

function ChecklistCard({
  item,
  checked,
  expanded,
  highlighted,
  itemRef,
  onToggle,
  onToggleExpand,
  onJumpToGuide,
  onJumpToTemplate,
  onJumpToEmailCheck,
}: ChecklistCardProps) {
  const whyId = `prep-why-${item.id}`;

  return (
    <li
      ref={itemRef}
      className={`prep-card prep-card-hover scroll-mt-24 rounded-xl p-4 sm:p-5 ${
        highlighted
          ? "border-accent ring-2 ring-accent"
          : checked
            ? "border-emerald-400/25 bg-emerald-950/15 opacity-80"
            : item.priority === "p1"
              ? "border-l-2 border-l-accent/80"
              : ""
      }`}
    >
      <div className="flex items-start gap-3.5">
        <label
          htmlFor={`prep-check-${item.id}`}
          className="mt-0.5 block shrink-0 cursor-pointer"
        >
          <input
            type="checkbox"
            id={`prep-check-${item.id}`}
            checked={checked}
            onChange={onToggle}
            aria-label={item.title}
            className="sr-only peer"
          />
          <span
            aria-hidden="true"
            className={`flex h-[22px] w-[22px] items-center justify-center rounded-md border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-accent peer-focus-visible:outline-offset-2 ${
              checked
                ? "border-accent bg-accent text-slate-950"
                : "border-slate-600 bg-background"
            }`}
          >
            <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
              <path
                d="M5 12.5l4.2 4.2L19 7"
                stroke="currentColor"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="prep-check-path"
                data-checked={checked ? "true" : "false"}
              />
            </svg>
          </span>
        </label>
        <div className="min-w-0 flex-1">
          <label htmlFor={`prep-check-${item.id}`} className="block cursor-pointer">
            <span
              className={`block font-semibold leading-snug ${
                checked ? "text-muted line-through" : "text-foreground"
              }`}
            >
              {item.title}
            </span>
            <span className="mt-1 block text-sm leading-relaxed text-muted">
              {item.summary}
            </span>
          </label>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`rounded-full border px-2.5 py-0.5 font-semibold ${PRIORITY_BADGE_STYLES[item.priority]}`}
            >
              {PRIORITY_META[item.priority].badge}
            </span>
            <span className="prep-mono rounded-full border border-border bg-background px-2.5 py-0.5 font-medium text-foreground">
              ~{item.minutes} min
            </span>
            <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-muted">
              {item.audiences.map((aud) => AUDIENCE_LABELS[aud]).join(" · ")}
            </span>
            <span className="text-muted">{SPRINT_LABELS[item.sprint]}</span>
          </div>

          <div className="mt-3">
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={whyId}
              onClick={onToggleExpand}
              className="prep-btn inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-accent transition-colors hover:text-accent-hover"
            >
              Why this matters (60s)
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="currentColor"
                className={`h-4 w-4 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
              >
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 10.94l3.71-3.71a.75.75 0 1 1 1.06 1.06l-4.24 4.24a.75.75 0 0 1-1.06 0L5.25 8.29a.75.75 0 0 1-.02-1.08Z"
                />
              </svg>
            </button>

            <div className="prep-accordion" data-open={expanded ? "true" : "false"}>
              <div id={whyId} className="mt-3 border-t border-border pt-3">
              <p className="text-sm leading-relaxed text-muted">{item.whyItMatters}</p>

              {(item.guideLink || item.templateLink || item.toolLink) && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {item.guideLink && (
                    <button
                      type="button"
                      onClick={() => onJumpToGuide(item.guideLink!.platformId)}
                      className="prep-btn rounded-lg border border-accent/50 bg-accent/10 px-3.5 py-2 text-sm font-semibold text-accent transition-colors hover:border-accent hover:bg-accent/20"
                    >
                      {item.guideLink.label} →
                    </button>
                  )}
                  {item.templateLink && (
                    <button
                      type="button"
                      onClick={() => onJumpToTemplate(item.templateLink!.templateId)}
                      className="prep-btn rounded-lg border border-accent/50 bg-accent/10 px-3.5 py-2 text-sm font-semibold text-accent transition-colors hover:border-accent hover:bg-accent/20"
                    >
                      {item.templateLink.label} →
                    </button>
                  )}
                  {item.toolLink && (
                    <button
                      type="button"
                      onClick={onJumpToEmailCheck}
                      className="prep-btn rounded-lg border border-accent/50 bg-accent/10 px-3.5 py-2 text-sm font-semibold text-accent transition-colors hover:border-accent hover:bg-accent/20"
                    >
                      {item.toolLink.label} →
                    </button>
                  )}
                </div>
              )}

              {item.episodeLink && (
                <p className="mt-3 text-xs text-muted">
                  <Link
                    href={`/episodes/${item.episodeLink.slug}`}
                    title={item.episodeLink.label}
                    className="transition-colors hover:text-accent"
                  >
                    Listen: {item.episodeLink.title} →
                  </Link>
                </p>
              )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

export default function PrepChecklist({
  checkedIds,
  highlightedItemId,
  onToggleItem,
  onOpenTriage,
  onJumpToGuide,
  onJumpToTemplate,
  onJumpToEmailCheck,
  onOpenPrint,
}: PrepChecklistProps) {
  const [audience, setAudience] = useState<Audience | "all">("all");
  const [sprint, setSprint] = useState<Sprint | "all">("all");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [handledHighlight, setHandledHighlight] = useState<string | null>(null);
  const itemRefs = useRef<Record<string, HTMLLIElement | null>>({});

  if (highlightedItemId && highlightedItemId !== handledHighlight) {
    setHandledHighlight(highlightedItemId);
    const target = CHECKLIST_ITEMS.find((item) => item.id === highlightedItemId);
    if (target) {
      if (audience !== "all" && !target.audiences.includes(audience)) {
        setAudience("all");
      }
      if (sprint !== "all" && target.sprint !== sprint) {
        setSprint("all");
      }
      if (!expandedIds[highlightedItemId]) {
        setExpandedIds((prev) => ({ ...prev, [highlightedItemId]: true }));
      }
    }
  }

  const checkedSet = useMemo(() => new Set(checkedIds), [checkedIds]);
  const totalCount = CHECKLIST_ITEMS.length;
  const completedCount = useMemo(
    () => CHECKLIST_ITEMS.filter((item) => checkedSet.has(item.id)).length,
    [checkedSet],
  );

  const filteredItems = useMemo(
    () =>
      CHECKLIST_ITEMS.filter(
        (item) =>
          (audience === "all" || item.audiences.includes(audience)) &&
          (sprint === "all" || item.sprint === sprint),
      ),
    [audience, sprint],
  );

  const groupedItems = useMemo(
    () =>
      (["p1", "p2", "p3"] as PriorityLevel[])
        .map((priority) => ({
          priority,
          meta: PRIORITY_META[priority],
          items: filteredItems.filter((item) => item.priority === priority),
        }))
        .filter((group) => group.items.length > 0),
    [filteredItems],
  );

  useEffect(() => {
    if (!highlightedItemId) return;
    const timer = window.setTimeout(() => {
      itemRefs.current[highlightedItemId]?.scrollIntoView?.({
        behavior: "smooth",
        block: "center",
      });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [highlightedItemId]);

  const filterLabel =
    audience === "all" && sprint === "all"
      ? "All items"
      : [
          audience === "all" ? "All audiences" : AUDIENCE_LABELS[audience],
          sprint === "all" ? "All sprints" : SPRINT_LABELS[sprint],
        ].join(" · ");

  const handleOpenPrint = () => {
    onOpenPrint({
      kind: "checklist",
      title: "Preparing for AI — Security Prep Checklist",
      subtitle: `${completedCount} of ${totalCount} completed (${filterLabel}) · preparingforai.net/prep`,
      markdown: buildChecklistExportMarkdown(checkedIds, filterLabel),
      checklistItems: groupedItems.map((group) => ({
        priorityLabel: group.meta.label,
        items: group.items.map((item) => ({
          title: item.title,
          summary: item.summary,
          minutes: item.minutes,
          checked: checkedSet.has(item.id),
        })),
      })),
    });
  };

  return (
    <section aria-label="Security prep checklist" className="space-y-6">
      <div className="rounded-xl border border-border bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-56 flex-1 items-center gap-4">
            <span className="prep-mono prep-tabular whitespace-nowrap text-sm font-semibold text-foreground">
              {completedCount} of {totalCount} completed
            </span>
            <div
              role="progressbar"
              aria-label="Checklist completion"
              aria-valuemin={0}
              aria-valuemax={totalCount}
              aria-valuenow={completedCount}
              className="h-2.5 flex-1 overflow-hidden rounded-full bg-border"
            >
              <div
                className="h-full rounded-full bg-accent transition-all duration-300"
                style={{
                  width: `${totalCount > 0 ? (completedCount / totalCount) * 100 : 0}%`,
                }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={handleOpenPrint}
            className="prep-btn rounded-lg border border-border bg-background px-3.5 py-2 text-sm font-semibold text-foreground transition-colors hover:border-accent hover:text-accent"
          >
            Export / Print
          </button>
        </div>
        <div className="mt-4 border-t border-border/70 pt-3 text-sm text-muted">
          Not sure where to start?{" "}
          <button
            type="button"
            onClick={onOpenTriage}
            className="prep-btn rounded-lg font-semibold text-accent transition-colors hover:text-accent-hover"
          >
            Take the 60-sec check →
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
            Who is this for?
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by audience">
            {(["all", "personal", "parents", "business"] as const).map((value) => (
              <FilterPill
                key={value}
                active={audience === value}
                onClick={() => setAudience(value)}
              >
                {value === "all" ? "All" : AUDIENCE_LABELS[value]}
              </FilterPill>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
            Time sprint
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by time sprint">
            {(["all", "quick", "weekend", "business"] as const).map((value) => (
              <FilterPill
                key={value}
                active={sprint === value}
                onClick={() => setSprint(value)}
              >
                {value === "all" ? "All sprints" : SPRINT_LABELS[value]}
              </FilterPill>
            ))}
          </div>
        </div>
      </div>

      {groupedItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface/50 px-6 py-10 text-center">
          <p className="font-semibold text-foreground">No items match these filters.</p>
          <p className="mt-1 text-sm text-muted">
            Try a different audience or time sprint combination.
          </p>
          <button
            type="button"
            onClick={() => {
              setAudience("all");
              setSprint("all");
            }}
            className="mt-4 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-accent hover:text-accent"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedItems.map((group) => {
            const groupDone = group.items.filter((item) => checkedSet.has(item.id)).length;
            return (
              <section key={group.priority} aria-labelledby={`prep-group-${group.priority}`}>
                <div className="mb-3">
                  <h3
                    id={`prep-group-${group.priority}`}
                    className="text-base font-semibold text-accent"
                  >
                    {group.meta.label}
                    <span className="prep-mono prep-tabular ml-2 text-sm font-normal text-muted">
                      {groupDone}/{group.items.length}
                    </span>
                  </h3>
                  <p className="mt-1 text-sm text-muted">{group.meta.description}</p>
                </div>
                <ul className="space-y-3">
                  {group.items.map((item) => (
                    <ChecklistCard
                      key={item.id}
                      item={item}
                      checked={checkedSet.has(item.id)}
                      expanded={Boolean(expandedIds[item.id])}
                      highlighted={highlightedItemId === item.id}
                      itemRef={(node) => {
                        itemRefs.current[item.id] = node;
                      }}
                      onToggle={() => onToggleItem(item.id)}
                      onToggleExpand={() =>
                        setExpandedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                      }
                      onJumpToGuide={onJumpToGuide}
                      onJumpToTemplate={onJumpToTemplate}
                      onJumpToEmailCheck={onJumpToEmailCheck}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}
