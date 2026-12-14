"use client";

import { useMemo } from "react";
import { TRIAGE_QUESTIONS, computeTriageRecommendations } from "../../lib/prep-kit";
import type {
  PlatformId,
  TemplateId,
  TriageAnswerValue,
} from "../../lib/prep-kit";

export interface PrepTriageProps {
  answers: Record<string, TriageAnswerValue>;
  onAnswer: (questionId: string, value: TriageAnswerValue) => void;
  onResetAnswers: () => void;
  onJumpToChecklistItem: (itemId: string) => void;
  onJumpToGuide: (platformId: PlatformId) => void;
  onJumpToTemplate: (templateId: TemplateId) => void;
  onJumpToEmailCheck: () => void;
}

const ANSWER_OPTIONS: Array<{ value: TriageAnswerValue; label: string }> = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "unsure", label: "Not sure" },
];

const TEMPLATE_ACTION_LABELS: Record<TemplateId, string> = {
  safeword: "Open Family Safe-Word Card →",
  "wire-sop": "Open Wire Callback SOP →",
  voicemail: "Open Voicemail Reset Script →",
  "checklist-export": "Open Checklist Export →",
};

export default function PrepTriage({
  answers,
  onAnswer,
  onResetAnswers,
  onJumpToChecklistItem,
  onJumpToGuide,
  onJumpToTemplate,
  onJumpToEmailCheck,
}: PrepTriageProps) {
  const answeredCount = TRIAGE_QUESTIONS.filter(
    (question) => answers[question.id] !== undefined,
  ).length;
  const totalQuestions = TRIAGE_QUESTIONS.length;
  const allAnswered = answeredCount === totalQuestions;
  const recommendations = useMemo(() => computeTriageRecommendations(answers), [answers]);

  return (
    <section aria-label="60-second security check" className="space-y-6">
      <div className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-widest text-accent">
              60-Second Check
            </p>
            <h2 className="mt-1 text-xl font-bold text-foreground sm:text-2xl">
              Find your biggest security gaps first
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
              Answer 5 plain-English questions about how you and your family or business
              handle email, passwords, and phone calls. No data leaves your browser — your
              answers stay on this device.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-36 sm:w-44">
              <p className="prep-mono prep-tabular text-xs font-semibold text-muted">
                {answeredCount} of {totalQuestions} answered
              </p>
              <div
                role="progressbar"
                aria-label="Check progress"
                aria-valuemin={0}
                aria-valuemax={totalQuestions}
                aria-valuenow={answeredCount}
                className="mt-1.5 h-1 overflow-hidden rounded-full bg-border"
              >
                <div
                  className="h-full rounded-full bg-accent transition-all duration-300"
                  style={{ width: `${(answeredCount / totalQuestions) * 100}%` }}
                />
              </div>
            </div>
            {answeredCount > 0 && (
              <button
                type="button"
                onClick={onResetAnswers}
                className="text-xs font-medium text-muted underline-offset-4 transition-colors hover:text-accent hover:underline"
              >
                Retake check
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {TRIAGE_QUESTIONS.map((question, index) => {
          const selected = answers[question.id];
          return (
            <fieldset key={question.id} className="prep-card rounded-xl p-4 sm:p-5">
              <legend className="sr-only">Question {index + 1}</legend>
              <p className="font-semibold leading-snug text-foreground">
                <span className="prep-mono mr-2 inline-flex h-6 min-w-6 -translate-y-px items-center justify-center rounded-full border border-border bg-background px-1.5 align-middle text-xs font-semibold text-accent">
                  Q{index + 1}
                </span>
                {question.prompt}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{question.helpText}</p>
              <div
                className="mt-4 flex flex-wrap gap-2"
                role="group"
                aria-label={`Answer question ${index + 1}`}
              >
                {ANSWER_OPTIONS.map((option) => {
                  const isActive = selected === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => onAnswer(question.id, option.value)}
                      className={`prep-btn min-h-[40px] rounded-full border px-5 py-2 text-sm font-semibold transition-colors ${
                        isActive
                          ? "border-accent bg-accent/15 text-accent font-semibold"
                          : "border-border bg-background text-foreground hover:border-accent/60 hover:text-accent"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          );
        })}
      </div>

      {answeredCount > 0 && (
        <section
          aria-live="polite"
          aria-labelledby="prep-triage-results-title"
          className={`rounded-2xl p-5 transition-all sm:p-6 ${
            allAnswered
              ? "prep-hero-surface shadow-lg shadow-black/10"
              : "border border-border bg-surface/70"
          }`}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 id="prep-triage-results-title" className="text-lg font-bold text-foreground sm:text-xl">
              Your Top 3 Fixes First
            </h3>
            <span className="text-xs text-muted">
              {allAnswered
                ? "All 5 questions answered"
                : `${answeredCount}/${totalQuestions} answered — ranked by risk`}
            </span>
          </div>

          {allAnswered && recommendations.length === 0 ? (
            <div className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-400/5 p-5">
              <p className="text-lg font-semibold text-emerald-300">Solid baseline!</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                None of the high-risk traps in this check apply to your answers. For bonus
                hardening, skim the full checklist — especially printing offline recovery
                codes, adding a carrier port-out lock, and auditing browser extensions.
              </p>
              <button
                type="button"
                onClick={() => onJumpToChecklistItem("backup-codes-offline")}
                className="prep-btn mt-4 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-semibold text-foreground transition-colors hover:border-accent hover:text-accent"
              >
                Jump to bonus hardening in the checklist →
              </button>
            </div>
          ) : recommendations.length > 0 ? (
            <ol className="mt-4 space-y-4">
              {recommendations.map((rec, index) => (
                <li
                  key={rec.questionId}
                  className="rounded-xl border border-border bg-surface/70 p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      aria-label={`Fix ${index + 1}`}
                      className="prep-mono flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-slate-900"
                    >
                      {index + 1}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                        rec.severity === "high"
                          ? "border-accent/50 bg-accent/15 text-accent"
                          : "border-border bg-background/60 text-muted"
                      }`}
                    >
                      {rec.severity === "high" ? "Highest Priority" : "Quick Win"}
                    </span>
                  </div>
                  <h4 className="mt-2.5 font-semibold leading-snug text-foreground">
                    {rec.fixTitle}
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{rec.fixReason}</p>
                  <div className="mt-3.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onJumpToChecklistItem(rec.checklistItemId)}
                      className="prep-btn rounded-lg bg-accent px-3.5 py-2 text-sm font-semibold text-slate-900 transition-colors hover:bg-accent-hover"
                    >
                      Go to checklist item →
                    </button>
                    {rec.guidePlatformId && (
                      <button
                        type="button"
                        onClick={() => onJumpToGuide(rec.guidePlatformId!)}
                        className="prep-btn rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-semibold text-foreground transition-colors hover:border-accent hover:text-accent"
                      >
                        Open click-path guide →
                      </button>
                    )}
                    {rec.templateId && (
                      <button
                        type="button"
                        onClick={() => onJumpToTemplate(rec.templateId!)}
                        className="prep-btn rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-semibold text-foreground transition-colors hover:border-accent hover:text-accent"
                      >
                        {TEMPLATE_ACTION_LABELS[rec.templateId]}
                      </button>
                    )}
                    {rec.toolTabId && (
                      <button
                        type="button"
                        onClick={onJumpToEmailCheck}
                        className="prep-btn rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-semibold text-foreground transition-colors hover:border-accent hover:text-accent"
                      >
                        Run Email Spoof Check →
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 text-sm text-muted">
              No risks flagged in your answers so far — keep going for your personalized
              ranking.
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-xs text-muted">
              {allAnswered
                ? "Tackle these in order — highest-risk gaps first."
                : `Answer the remaining ${totalQuestions - answeredCount} question${totalQuestions - answeredCount === 1 ? "" : "s"} to complete your check.`}
            </p>
            <button
              type="button"
              onClick={onResetAnswers}
              className="text-sm font-medium text-muted underline-offset-4 transition-colors hover:text-accent hover:underline"
            >
              Retake check
            </button>
          </div>
        </section>
      )}
    </section>
  );
}
