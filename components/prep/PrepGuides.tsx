"use client";

import { PLATFORM_GUIDES, type PlatformId } from "@/lib/prep-kit";

export interface PrepGuidesProps {
  activePlatform: PlatformId;
  onSelectPlatform: (platform: PlatformId) => void;
  onJumpToEmailCheck: () => void;
}

export default function PrepGuides({
  activePlatform,
  onSelectPlatform,
  onJumpToEmailCheck,
}: PrepGuidesProps) {
  const guide =
    PLATFORM_GUIDES.find((item) => item.id === activePlatform) ??
    PLATFORM_GUIDES[0];

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        aria-label="Choose a platform guide"
        className="flex flex-wrap gap-2"
      >
        {PLATFORM_GUIDES.map((item) => {
          const isActive = item.id === guide.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectPlatform(item.id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? "border-accent bg-accent font-bold text-slate-900"
                  : "border-border bg-surface text-muted hover:border-accent hover:text-accent"
              }`}
            >
              {item.shortLabel}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        className="rounded-xl border border-border bg-surface p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-lg font-bold tracking-tight text-foreground">
            {guide.name}
          </h3>
          <span className="rounded-full border border-emerald-400/40 bg-emerald-400/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
            Last verified: {guide.lastVerified}
          </span>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-muted">
          {guide.summary}
        </p>

        <a
          href={guide.officialUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-accent bg-accent px-4 py-2 text-sm font-semibold text-slate-900 transition-colors hover:border-accent-hover hover:bg-accent-hover"
        >
          {guide.officialUrlLabel} ↗
        </a>

        <div className="mt-6 grid gap-4">
          {guide.sections.map((section) => (
            <section
              key={section.heading}
              className="rounded-lg border border-border bg-background/50 p-4"
            >
              <h4 className="text-sm font-semibold text-accent">
                {section.heading}
              </h4>
              <ol className="mt-2.5 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-muted marker:font-semibold marker:text-foreground">
                {section.steps.map((step, index) => (
                  <li key={index}>{step}</li>
                ))}
              </ol>
            </section>
          ))}
        </div>

        <div className="mt-5 rounded-lg border border-amber-400/40 bg-amber-400/10 p-4">
          <p className="text-sm font-semibold text-accent">
            Platform gotcha: {guide.gotchaTitle}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-foreground">
            {guide.gotchaBody}
          </p>
        </div>

        {guide.id === "registrars" && (
          <div className="mt-5 border-t border-border pt-5">
            <button
              type="button"
              onClick={onJumpToEmailCheck}
              className="inline-flex items-center gap-1.5 rounded-lg border border-accent bg-accent/10 px-4 py-2 text-sm font-semibold text-accent transition-colors hover:bg-accent hover:text-slate-900"
            >
              Run the Email Spoof Check on your domain →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
