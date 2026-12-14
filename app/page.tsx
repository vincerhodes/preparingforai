import Image from "next/image";
import Link from "next/link";
import BuzzsproutPlayer from "@/components/BuzzsproutPlayer";
import EpisodeCard from "@/components/EpisodeCard";
import PlaceholderNotice from "@/components/PlaceholderNotice";
import { getAllArticles } from "@/lib/articles";
import { getCatalog, getOfficialPredictions } from "@/lib/catalog";
import { PREDICTION_EPISODES } from "@/lib/prediction-episodes";
import type { Episode } from "@/lib/episodes";
import { getEpisodes } from "@/lib/episodes";
import type { EpisodeMeta } from "@/lib/types";
import { getListenLinks, site } from "@/site.config";

export const revalidate = 3600;

type HomeEpisode = EpisodeMeta | Episode;

function episodeUrl(episode: HomeEpisode): string {
  if ("slug" in episode && episode.slug) {
    return `${site.url}/episodes/${episode.slug}`;
  }
  return "link" in episode ? episode.link : site.url;
}

function episodeKey(episode: HomeEpisode): string {
  if ("slug" in episode && episode.slug) return episode.slug;
  return "id" in episode ? episode.id : episode.title;
}

export default async function Home() {
  const catalog = getCatalog();
  const [episodes, articles, predictions] = await Promise.all([
    catalog.length > 0 ? Promise.resolve(catalog) : getEpisodes(),
    Promise.resolve(getAllArticles()),
    Promise.resolve(getOfficialPredictions()),
  ]);
  const latestEpisodes: HomeEpisode[] = episodes.slice(0, 5);
  const latestArticles = articles.slice(0, 3);
  const listenLinks = getListenLinks();

  const podcastSeriesJsonLd = {
    "@context": "https://schema.org",
    "@type": "PodcastSeries",
    name: site.name,
    description: site.description,
    url: site.url,
    ...(site.rssFeedUrl ? { webFeed: site.rssFeedUrl } : {}),
    author: site.hosts.map((host) => ({
      "@type": "Person",
      name: host.name,
    })),
  };

  const episodesJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: episodes.map((episode, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "PodcastEpisode",
        name: episode.title,
        ...(episode.description ? { description: episode.description } : {}),
        ...(episode.date ? { datePublished: episode.date } : {}),
        url: episodeUrl(episode),
        ...(episode.audioUrl
          ? {
              associatedMedia: {
                "@type": "MediaObject",
                contentUrl: episode.audioUrl,
              },
            }
          : {}),
        partOfSeries: {
          "@type": "PodcastSeries",
          name: site.name,
          url: site.url,
        },
      },
    })),
  };

  return (
    <div className="flex flex-col gap-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(podcastSeriesJsonLd) }}
      />
      {episodes.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(episodesJsonLd) }}
        />
      )}

      <section className="text-center">
        <Image
          src="/cover.jpg"
          alt={`${site.name} cover art`}
          width={160}
          height={160}
          priority
          className="mx-auto mb-6 rounded-2xl border border-border"
        />
        <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
          {site.name}
        </h1>
        <p className="mt-3 text-xl text-accent">{site.tagline}</p>
        <p className="mx-auto mt-5 max-w-xl leading-relaxed text-muted">
          {site.description}
        </p>
        {listenLinks.length > 0 && (
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {listenLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-border bg-surface px-5 py-2 text-sm font-medium text-foreground transition-colors hover:border-accent hover:text-accent"
              >
                Listen on {link.label}
              </a>
            ))}
          </div>
        )}
        <div className="mx-auto mt-8 max-w-xl">
          <BuzzsproutPlayer />
        </div>
      </section>

      <section aria-labelledby="prep-kit-callout">
        <div className="prep-hero-surface rounded-2xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-accent">
              <svg
                className="h-4 w-4 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3l7 3v5c0 4.97-3.05 9.18-7 10-3.95-.82-7-5.03-7-10V6l7-3z" />
                <path d="M9.5 12.2l1.8 1.8 3.7-4" />
              </svg>
              <span className="prep-mono tracking-wide">
                Free Public-Service Toolkit
              </span>
            </span>
            <span className="prep-mono inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
              <span
                className="h-1.5 w-1.5 rounded-full bg-emerald-400"
                aria-hidden="true"
              />
              Zero logins · Zero tracking
            </span>
          </div>

          <h2
            id="prep-kit-callout"
            className="prep-title mt-3 font-bold text-foreground"
          >
            AI-Era Security Prep Kit
          </h2>
          <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-muted sm:text-[15px]">
            Calm, step-by-step protection against AI voice cloning, real-time
            phishing, and business email spoofing — built for individuals, older
            parents, and small teams.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Link
              href="/prep#checklist"
              className="prep-card prep-card-hover prep-btn group flex items-start gap-3 rounded-xl p-3.5"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-accent/25 bg-accent/10 text-accent">
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="4" y="4" width="16" height="16" rx="3" />
                  <path d="M8.5 12.5l2.3 2.3 4.7-5.1" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground transition-colors group-hover:text-accent">
                  Role &amp; Sprint Checklist
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  15-min quick wins and weekend lockdown saved locally in your
                  browser.
                </p>
              </div>
            </Link>

            <Link
              href="/prep#guides"
              className="prep-card prep-card-hover prep-btn group flex items-start gap-3 rounded-xl p-3.5"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-accent/25 bg-accent/10 text-accent">
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="8" cy="15" r="4" />
                  <path d="M10.85 12.15L19 4" />
                  <path d="M18 5l2 2" />
                  <path d="M15 8l2 2" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground transition-colors group-hover:text-accent">
                  Direct Click-Path Guides
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  Exact menus to add passkeys and kill SMS recovery on Google,
                  Apple, and Microsoft.
                </p>
              </div>
            </Link>

            <Link
              href="/prep#templates"
              className="prep-card prep-card-hover prep-btn group flex items-start gap-3 rounded-xl p-3.5"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-accent/25 bg-accent/10 text-accent">
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6 9V4h12v5" />
                  <rect x="6" y="14" width="12" height="6" rx="1" />
                  <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground transition-colors group-hover:text-accent">
                  Printable Cards &amp; SOPs
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  Family Safe-Word fridge card, Wire Callback SOP, and voicemail
                  reset script.
                </p>
              </div>
            </Link>

            <Link
              href="/prep#email-check"
              className="prep-card prep-card-hover prep-btn group flex items-start gap-3 rounded-xl p-3.5"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-accent/25 bg-accent/10 text-accent">
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="M3 7l9 6 9-6" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground transition-colors group-hover:text-accent">
                  Live Email Spoof Check
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  Instant browser-side SPF, DMARC &amp; DKIM check with zero
                  server logging.
                </p>
              </div>
            </Link>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/prep"
              className="prep-btn inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-accent-hover"
            >
              <span>Open the Prep Kit</span>
              <svg
                className="h-4 w-4"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 10h12M11 5l5 5-5 5" />
              </svg>
            </Link>
            <Link
              href="/prep#triage"
              className="prep-btn rounded-full border border-border bg-background/70 px-4 py-2.5 text-sm font-medium text-foreground hover:border-accent/70 hover:text-accent"
            >
              Take the 60-sec check
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="latest-episodes">
        <div className="mb-5 flex items-baseline justify-between">
          <h2 id="latest-episodes" className="text-2xl font-bold text-foreground">
            Latest episodes
          </h2>
          <Link
            href="/episodes"
            className="text-sm text-accent transition-colors hover:text-accent-hover"
          >
            All episodes
          </Link>
        </div>
        {latestEpisodes.length > 0 ? (
          <div className="flex flex-col gap-4">
            {latestEpisodes.map((episode) => (
              <EpisodeCard key={episodeKey(episode)} episode={episode} />
            ))}
          </div>
        ) : (
          <PlaceholderNotice title="Episodes temporarily unavailable">
            The episode feed couldn&apos;t be loaded just now. Please check
            back soon — or listen in your favourite podcast app in the
            meantime.
          </PlaceholderNotice>
        )}
      </section>

      <section aria-labelledby="predictions-mcp">
        <div className="rounded-2xl border border-accent/30 bg-surface p-6 sm:p-7">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
            Predictions &amp; MCP
          </p>
          <h2 id="predictions-mcp" className="mt-2 text-2xl font-bold tracking-tight text-foreground">
            Track the forecasts. Wire up your AI.
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Link
              href="/predictions"
              className="rounded-xl border border-border bg-background/60 p-5 transition-colors hover:border-accent/60"
            >
              <p className="text-3xl font-bold tracking-tight text-accent">
                {predictions.length}
              </p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                Official predictions
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                On-the-record calls from {PREDICTION_EPISODES.length} prediction
                episodes &amp; segments — scored with receipts and live
                Polymarket odds.
              </p>
              <p className="mt-3 text-sm font-medium text-accent transition-colors hover:text-accent-hover">
                Browse predictions &rarr;
              </p>
            </Link>
            <Link
              href="/mcp"
              className="rounded-xl border border-border bg-background/60 p-5 transition-colors hover:border-accent/60"
            >
              <p className="text-3xl font-bold tracking-tight text-accent">MCP</p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                Connect your AI client
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Plug Claude, ChatGPT, or Cursor into the show&apos;s full back
                catalog — episodes, transcripts, stances, and predictions.
              </p>
              <p className="mt-3 text-sm font-medium text-accent transition-colors hover:text-accent-hover">
                Set up the MCP server &rarr;
              </p>
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="latest-articles">
        <div className="mb-5 flex items-baseline justify-between">
          <h2 id="latest-articles" className="text-2xl font-bold text-foreground">
            Latest articles
          </h2>
          <Link
            href="/articles"
            className="text-sm text-accent transition-colors hover:text-accent-hover"
          >
            All articles
          </Link>
        </div>
        {latestArticles.length > 0 ? (
          <ul className="flex flex-col gap-4">
            {latestArticles.map((article) => (
              <li
                key={article.slug}
                className="rounded-lg border border-border bg-surface p-5 transition-colors hover:border-accent/60"
              >
                <Link href={`/articles/${article.slug}`} className="block">
                  <h3 className="text-lg font-semibold text-foreground">
                    {article.title}
                  </h3>
                  <p className="mt-1 text-sm text-muted">
                    {article.date} · {article.author}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {article.description}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <PlaceholderNotice title="No articles yet">
            Drop a markdown file into{" "}
            <code className="rounded bg-background px-1 py-0.5">content/articles/</code>{" "}
            and it will show up here.
          </PlaceholderNotice>
        )}
      </section>
    </div>
  );
}
