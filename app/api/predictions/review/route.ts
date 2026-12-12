import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminToken } from "@/lib/admin-auth";
import { getPredictions } from "@/lib/catalog";
import {
  applyReviewsToPredictions,
  castPredictionVote,
  getReviewMap,
  resolveDispute,
  setPredictionTier,
} from "@/lib/reviews";
import type { HostVote, PredictionTier, ReviewStatus, Voter } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VOTERS: Voter[] = ["jimmy", "matt"];
const HOST_VOTES: HostVote[] = ["approve", "reject"];
const DISPUTE_RESOLUTIONS: ReviewStatus[] = ["approved", "rejected"];
const TIERS: PredictionTier[] = ["official", "casual"];

async function isAdmin(): Promise<boolean> {
  const cookieStore = await cookies();
  return verifyAdminToken(cookieStore.get(ADMIN_COOKIE_NAME)?.value);
}

export async function GET(): Promise<NextResponse> {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({
    reviews: getReviewMap(),
    predictions: applyReviewsToPredictions(getPredictions(), {
      includeRejected: true,
    }),
  });
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (typeof payload !== "object" || payload === null) {
    return NextResponse.json({ error: "Invalid review" }, { status: 400 });
  }
  const rawId = "id" in payload ? payload.id : undefined;
  if (typeof rawId !== "string" || !rawId.trim()) {
    return NextResponse.json({ error: "Invalid review" }, { status: 400 });
  }
  const id = rawId.trim();
  if (id.length > 128 || !getPredictions().some((prediction) => prediction.id === id)) {
    return NextResponse.json({ error: "Unknown prediction" }, { status: 400 });
  }

  const tier = "tier" in payload ? payload.tier : undefined;
  if (tier !== undefined) {
    if (typeof tier !== "string" || !TIERS.includes(tier as PredictionTier)) {
      return NextResponse.json({ error: "Invalid tier" }, { status: 400 });
    }
    const entry = setPredictionTier(id, tier as PredictionTier);
    return NextResponse.json({
      ok: true,
      id,
      tier: entry.tier,
      featured: entry.tier === "official",
      reviewStatus: entry.reviewStatus,
      reviewVotes: entry.votes ?? {},
      updatedAt: entry.updatedAt,
    });
  }

  const resolve =
    "resolve" in payload ? payload.resolve : undefined;
  if (resolve !== undefined) {
    if (
      typeof resolve !== "string" ||
      !DISPUTE_RESOLUTIONS.includes(resolve as ReviewStatus)
    ) {
      return NextResponse.json({ error: "Invalid review" }, { status: 400 });
    }
    const entry = resolveDispute(id, resolve as "approved" | "rejected");
    return NextResponse.json({
      ok: true,
      id,
      reviewStatus: entry.reviewStatus,
      reviewVotes: entry.votes ?? {},
      updatedAt: entry.updatedAt,
    });
  }

  const voter = "voter" in payload ? payload.voter : undefined;
  const vote = "vote" in payload ? payload.vote : undefined;
  if (
    typeof voter !== "string" ||
    !VOTERS.includes(voter as Voter) ||
    (vote !== null &&
      (vote === undefined ||
        typeof vote !== "string" ||
        !HOST_VOTES.includes(vote as HostVote)))
  ) {
    return NextResponse.json({ error: "Invalid review" }, { status: 400 });
  }

  const entry = castPredictionVote(
    id,
    voter as Voter,
    (vote ?? null) as HostVote | null,
  );
  return NextResponse.json({
    ok: true,
    id,
    reviewStatus: entry.reviewStatus,
    reviewVotes: entry.votes ?? {},
    updatedAt: entry.updatedAt,
  });
}
