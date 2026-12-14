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
              className={`prep-btn rounded-full px-3.5 py-1.5 text-xs ${
                isActive
                  ? "border border-accent bg-accent font-bold text-slate-950"
                  : "prep-card font-medium text-muted hover:border-accent/60 hover:text-accent"
              }`}
            >
              {item.shortLabel}
            </button>
          );
        })}
      </div>

      <div
        key={guide.id}
        role="tabpanel"
        className="prep-panel-enter rounded-xl border border-border bg-surface p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="prep-title font-bold text-foreground">
            {guide.name}
          </h3>
          <span className="prep-mono inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-emerald-400"
            />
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
          className="prep-btn mt-4 inline-flex items-center gap-1.5 rounded-lg border border-accent bg-accent px-4 py-2 text-sm font-semibold text-slate-900 hover:border-accent-hover hover:bg-accent-hover"
        >
          {guide.officialUrlLabel}
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-3.5 w-3.5"
          >
            <path d="M5 11 11 5M6 5h5v5" />
          </svg>
        </a>

        <div className="mt-6 grid gap-4">
          {guide.sections.map((section) => (
            <section key={section.heading} className="prep-card rounded-lg p-4">
              <h4 className="text-sm font-semibold text-accent">
                {section.heading}
              </h4>
              <ol className="mt-4 space-y-3.5">
                {section.steps.map((step, index) => (
                  <li
                    key={index}
                    className="relative flex items-start gap-3 after:absolute after:left-[11px] after:top-6 after:h-[calc(100%-10px)] after:w-px after:bg-border last:after:hidden"
                  >
                    <span className="prep-mono relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-accent/35 bg-surface text-[11px] font-bold text-accent">
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1 pt-0.5 text-sm leading-relaxed text-muted">
                      {step}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>

        <div className="mt-5 rounded-lg border border-amber-400/30 border-l-2 border-l-accent bg-amber-400/10 p-4">
          <div className="flex items-center gap-2">
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4 shrink-0 text-accent"
            >
              <circle cx="10" cy="10" r="7.5" />
              <path d="M10 9.25v4M10 6.5h.01" />
            </svg>
            <p className="text-sm font-semibold text-accent">
              Platform gotcha: {guide.gotchaTitle}
            </p>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-foreground">
            {guide.gotchaBody}
          </p>
        </div>

        {guide.id === "registrars" && (
          <div className="mt-5 border-t border-border pt-5">
            <button
              type="button"
              onClick={onJumpToEmailCheck}
              className="prep-btn inline-flex items-center gap-1.5 rounded-lg border border-accent bg-accent/10 px-4 py-2 text-sm font-semibold text-accent hover:bg-accent hover:text-slate-900"
            >
              Run the Email Spoof Check on your domain →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
