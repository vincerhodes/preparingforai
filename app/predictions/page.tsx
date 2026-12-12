import type { Metadata } from "next";
import { cookies } from "next/headers";
import PredictionsBoard from "@/components/PredictionsBoard";
import { ADMIN_COOKIE_NAME, verifyAdminToken } from "@/lib/admin-auth";
import { getBenchmarkPredictions, getPredictions } from "@/lib/catalog";
import { hydratePredictionsWithPolymarket } from "@/lib/polymarket";
import { PREDICTION_EPISODES } from "@/lib/prediction-episodes";
import { applyReviewsToPredictions } from "@/lib/reviews";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Predictions",
  description:
    "Jimmy and Matt's official on-the-record AI predictions from dedicated prediction episodes and segments — verified once target dates pass, benchmarked against Ed Zitron and Sam Altman, with live Polymarket odds.",
};

export default async function PredictionsPage() {
  const cookieStore = await cookies();
  const isAdmin = verifyAdminToken(
    cookieStore.get(ADMIN_COOKIE_NAME)?.value,
  );
  const reviewedPredictions = applyReviewsToPredictions(getPredictions(), {
    includeRejected: isAdmin,
  });
  const [hydratedPredictions, hydratedBenchmarks] = await Promise.all([
    hydratePredictionsWithPolymarket(reviewedPredictions),
    hydratePredictionsWithPolymarket(getBenchmarkPredictions()),
  ]);

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight text-foreground">
        Predictions Tracker
      </h1>
      <p className="mt-2 text-muted">
        Jimmy &amp; Matt&apos;s official on-the-record predictions from
        dedicated prediction episodes and segments — dated, verified against
        real outcomes, and benchmarked against{" "}
        <strong>Ed Zitron</strong> and <strong>Sam Altman</strong>, with live
        Polymarket odds on the open calls. Want the wider transcript archive of
        passing on-air takes too? Switch tabs below.
      </p>

      <div className="mt-8">
        <PredictionsBoard
          predictions={hydratedPredictions}
          benchmarks={hydratedBenchmarks}
          predictionEpisodes={[...PREDICTION_EPISODES]}
          initialIsAdmin={isAdmin}
        />
      </div>
    </div>
  );
}
