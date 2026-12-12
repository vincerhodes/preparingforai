import type { Prediction, PredictionEpisodeSpotlight } from "./types";

/**
 * Curated list of episodes containing formal on-the-record prediction rounds,
 * dedicated prediction episodes, or explicit prediction add-ons (newest first).
 */
export const PREDICTION_EPISODES: readonly PredictionEpisodeSpotlight[] = [
  {
    slug: "s4-2026-09-26-season-4-opener-ai-doom-and-the-us-v-china",
    shortTitle: "Season 4: Next 18 Months",
    episodeTitle: "SEASON 4 OPENER: AI Doom and the US v China race",
    date: "2026-09-26",
    season: 4,
    kind: "segment",
    kindLabel: "Prediction Segment",
    segmentTitle: "Our Predictions For 18 Months",
    timestampSec: 3914,
    blurb:
      "Jimmy's AGI & medical-breakthrough outlook vs. Matt's written-down 6–18 month cascading failures, Ghost GDP, and closed internet.",
  },
  {
    slug: "s3-2026-09-07-gpt-6-astra-agentic-browsers-agi-by-christ",
    shortTitle: "AGI by Christmas & ASI Bets",
    episodeTitle:
      "GPT-6 ASTRA, AGENTIC BROWSERS & AGI BY CHRISTMAS: Jimmy & Matt debate their favourite AI stories from Aug/Sept 2026",
    date: "2026-09-07",
    season: 3,
    kind: "segment",
    kindLabel: "Prediction Segment",
    segmentTitle: "AGI By Christmas And ASI Bets",
    timestampSec: 4610,
    blurb:
      "Direct on-air bets: Jimmy calls AGI by Christmas 2026 and ASI in 2027; Matt sets 2028 as the latest for passable AGI.",
  },
  {
    slug: "s3-2026-06-26-the-great-ai-backlash-have-we-reached-the",
    shortTitle: "The Great AI Backlash: 2027",
    episodeTitle:
      "THE GREAT AI BACKLASH: Have we reached the tipping point and what comes next?",
    date: "2026-06-26",
    season: 3,
    kind: "segment",
    kindLabel: "Prediction Segment",
    segmentTitle: "Predictions Mass Protests And Election Politics",
    timestampSec: 3700,
    blurb:
      "Dedicated 2027 backlash round covering mass protests, AI as the #1 election issue, European make-work schemes, and the bubble pop.",
  },
  {
    slug: "s2-2025-07-16-prophet-profits-losses-jimmy-and-matt-revi",
    shortTitle: "Prophet Profits Losses",
    episodeTitle:
      "PROPHET PROFITS LOSSES: Jimmy and Matt revisit their summer 2024 AI Predictions",
    date: "2025-07-16",
    season: 2,
    kind: "episode",
    kindLabel: "Prediction Episode",
    segmentTitle: "Revisiting Past AI Predictions & Final New Predictions",
    timestampSec: 0,
    blurb:
      "Full dedicated scorecard episode grading Summer 2024 calls on air and locking in new calls on agentic coding, AI ads, home robots, and Apple.",
  },
  {
    slug: "s2-2025-02-26-digital-simulation-v-divine-creation-do-ai",
    shortTitle: "20-Year Consciousness Calls",
    episodeTitle:
      "DIGITAL SIMULATION v DIVINE CREATION: Do AI advances prove we are living in a simulation?",
    date: "2025-02-26",
    season: 2,
    kind: "addon",
    kindLabel: "Prediction Segment",
    segmentTitle: "Predictions on future AI consciousness",
    timestampSec: 3042,
    blurb:
      "Explicit 20-year predictions on artificial brains, simulated micro-worlds, and machines that believe they are conscious.",
  },
  {
    slug: "s2-2024-10-23-gpt-voice-pocket-ai-s-nobel-prize-matt-jim",
    shortTitle: "OpenAI 5-Year Add-On",
    episodeTitle:
      "GPT VOICE, POCKET AI's & NOBEL PRIZE: Matt & Jimmy debate their favourite AI Stories from September & October 2024",
    date: "2024-10-23",
    season: 2,
    kind: "addon",
    kindLabel: "Official Add-On",
    segmentTitle: "The Future of OpenAI Models",
    timestampSec: 3196,
    blurb:
      "Jimmy adds an official five-year call onto the Summer 2024 slate: OpenAI may no longer exist in five years.",
  },
  {
    slug: "s2-2024-08-24-the-secret-ai-takeover-the-terrifying-real",
    shortTitle: "Summer 2024 Predictions",
    episodeTitle:
      "THE SECRET AI TAKEOVER: The terrifying reality, are you already a digital slave?",
    date: "2024-08-24",
    season: 2,
    kind: "segment",
    kindLabel: "Prediction Episode",
    segmentTitle: "Jimmy and Matt's AI predictions",
    timestampSec: 3348,
    blurb:
      "The original 30-minute round-by-round predictions segment covering end of 2024, 2025, and 2026 across models, open source, medicine, video, robots, and protests.",
  },
];

const SPOTLIGHT_BY_SLUG = new Map<string, PredictionEpisodeSpotlight>(
  PREDICTION_EPISODES.map((episode) => [episode.slug, episode]),
);

export function getPredictionEpisodeBySlug(
  slug: string,
): PredictionEpisodeSpotlight | undefined {
  return SPOTLIGHT_BY_SLUG.get(slug);
}

export function isOfficialPrediction(
  prediction: Pick<Prediction, "tier" | "featured">,
): boolean {
  if (prediction.tier) return prediction.tier === "official";
  return Boolean(prediction.featured);
}
