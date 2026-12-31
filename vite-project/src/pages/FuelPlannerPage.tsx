/**
 * Fuel Planner Page
 * Thin wrapper that renders the Fuel Planner, pre-filled from the athlete's
 * goal race when the "fuel" integration is enabled, or from the Race
 * Simulator's "Plan your fueling" link (?raceType=&hours=&minutes=). A share
 * link adds &carbs= and opens the finished plan.
 */

import { useSearchParams } from "react-router-dom";
import { FuelPlannerV2 } from "@/features/fuel";
import { parseFuelParams } from "@/features/fuel/shareLink";
import { useAuth } from "@/features/auth/AuthContext";
import { useTrainingGoals, goalToFuelInputs } from "@/features/goals";
import { fuelGuideLinks } from "@/features/seo-pages/seoPages";
import { SeoLinkList } from "@/components/seo/SeoLinkList";

export default function FuelPlannerPage() {
  const { user } = useAuth();
  const { goals, loading } = useTrainingGoals(user?.uid);
  const [searchParams] = useSearchParams();

  // Wait for the profile before mounting (prefill is applied on mount only).
  if (user && loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Loading…
      </div>
    );
  }

  // A link wins over the goal-race prefill.
  const fromLink = parseFuelParams(searchParams);
  const initialInputs =
    fromLink ??
    (goals?.enabledIntegrations?.includes("fuel")
      ? goalToFuelInputs(goals.goalRace)
      : undefined);

  return (
    <>
      <FuelPlannerV2 initialInputs={initialInputs} />
      <section className="px-4 sm:px-6 py-12">
        <SeoLinkList title="Fueling guides" links={fuelGuideLinks} className="max-w-4xl mx-auto" />
      </section>
    </>
  );
}
