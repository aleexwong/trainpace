import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Navigate, useParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";

import { getRelatedLinks, getSeoUrl, raceSeoPageMap } from "@/features/seo-pages/seoPages";
import marathonData from "@/data/marathon-data.json";
import StaticRouteMap from "@/components/utils/StaticRouteMap";
import { db } from "@/lib/firebase";
import { resolveRaceOverride } from "@/config/routes";
import { raceGuideDescription } from "@/features/seo-pages/raceGuides";
import { useRaceGuide } from "@/features/seo-pages/hooks/useRaceGuide";
import {
  RaceFaq,
  RaceFuelingNote,
  RaceHowTo,
  RacePacing,
  RaceTips,
} from "@/features/seo-pages/components/RacePrepBlocks";
import { SeoLinkList } from "@/components/seo/SeoLinkList";
import { RaceGuideSection } from "@/features/seo-pages/components/RaceGuideSection";
import { courseGainLoss, isMeasuredCourse, COURSE_ELEVATION_NOTE } from "@/features/elevation/courseElevation";

type MarathonPreviewRoute = {
  name: string;
  city: string;
  country: string;
  distance: number;
  elevationGain: number;
  elevationLoss: number;
  startElevation: number;
  endElevation: number;
  description: string;
  raceDate: string;
  website: string;
  tips: string[];
  fuelingNotes?: string;
  faq?: Array<{ question: string; answer: string }>;
  paceStrategy?: {
    summary: string;
    segments: Array<{ miles: string; terrain: string; advice: string }>;
  };
  slug: string;
  thumbnailPoints: Array<{ lat: number; lng: number; ele?: number; dist?: number }>;
};

const marathonRoutesData = marathonData as Record<string, MarathonPreviewRoute>;

/** "1-5" → "Miles 1-5", "26" → "Mile 26". */
function milesLabel(miles: string) {
  return `${/^\d+$/.test(miles) ? "Mile" : "Miles"} ${miles}`;
}

function buildBreadcrumbJsonLd(path: string, label: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "TrainPace",
        item: "https://trainpace.com/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Race Prep",
        item: "https://trainpace.com/race",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: label,
        item: getSeoUrl(path),
      },
    ],
  };
}

export default function RaceSeoLanding() {
  const { raceSlug } = useParams();
  const [routeOverrides, setRouteOverrides] =
    useState<Partial<MarathonPreviewRoute> | null>(null);
  // Firestore may replace the bundled thumbnail points with the fuller track.
  // The map waits for that to settle so the page buys one static image, not
  // one per geometry.
  const [pointsPending, setPointsPending] = useState(true);

  const page = raceSlug ? raceSeoPageMap.get(raceSlug) : undefined;

  const basePreviewRoute = page?.previewRouteKey
    ? marathonRoutesData[page.previewRouteKey]
    : undefined;

  // Races without GPX course data get a researched guide instead.
  const guide = useRaceGuide(page?.slug, Boolean(page) && !basePreviewRoute);
  const description = guide ? raceGuideDescription(guide) : page?.description ?? "";

  useEffect(() => {
    if (!page) return;
    let cancelled = false;

    const loadFromFirestore = async () => {
      if (!page.previewRouteKey || !basePreviewRoute?.slug) {
        setRouteOverrides(null);
        setPointsPending(false);
        return;
      }

      try {
        const { docId: resolvedId, raceDate } = await resolveRaceOverride(page.previewRouteKey, basePreviewRoute.slug);
        const ref = doc(db, "gpx_uploads", resolvedId);
        const snap = await getDoc(ref);
        if (!snap.exists()) return;

        type FirestoreRouteDoc = {
          staticRouteData?: { elevationProfile?: Array<{ elevation: number }>; totalDistance?: number; totalElevationGain?: number; totalElevationLoss?: number };
          metadata?: { totalDistance?: number; elevationGain?: number; elevationLoss?: number; startElevation?: number; endElevation?: number };
          thumbnailPoints?: Array<{ lat: number; lng: number; ele?: number; dist?: number }>;
          displayPoints?: Array<{ lat: number; lng: number; ele?: number; dist?: number }>;
        };
        const data = snap.data() as FirestoreRouteDoc;
        const staticData = data?.staticRouteData;
        const meta = data?.metadata;
        const points: Array<{ lat: number; lng: number; ele?: number; dist?: number }> =
          data?.thumbnailPoints || data?.displayPoints || [];

        const profile: Array<{ elevation: number }> = staticData?.elevationProfile || [];
        const startElevation =
          profile.length > 0 ? Math.round(profile[0].elevation) : undefined;
        const endElevation =
          profile.length > 0
            ? Math.round(profile[profile.length - 1].elevation)
            : undefined;

        const overrides: Partial<MarathonPreviewRoute> = {};

        const distance = staticData?.totalDistance ?? meta?.totalDistance;
        if (Number.isFinite(distance)) overrides.distance = distance;

        // Measured courses use the shared figure (same profile, same method
        // as the preview, picker and Elevation Finder); the rest keep the
        // stored route totals.
        const measured = courseGainLoss(
          page.previewRouteKey,
          resolvedId,
          staticData?.elevationProfile as Array<{ distanceKm: number; elevation: number }> | undefined
        );
        const elevationGain =
          measured?.gain ?? staticData?.totalElevationGain ?? meta?.elevationGain;
        if (Number.isFinite(elevationGain)) overrides.elevationGain = elevationGain;

        const elevationLoss =
          measured?.loss ?? staticData?.totalElevationLoss ?? meta?.elevationLoss;
        if (Number.isFinite(elevationLoss)) overrides.elevationLoss = elevationLoss;

        const start = startElevation ?? meta?.startElevation;
        if (Number.isFinite(start)) overrides.startElevation = start;

        const end = endElevation ?? meta?.endElevation;
        if (Number.isFinite(end)) overrides.endElevation = end;

        if (points.length > 0) overrides.thumbnailPoints = points;
        if (raceDate) overrides.raceDate = raceDate;

        if (!cancelled) {
          setRouteOverrides(overrides);
        }
      } catch (err) {
        console.error("Failed to load race route from Firestore:", err);
      } finally {
        if (!cancelled) setPointsPending(false);
      }
    };

    loadFromFirestore();

    return () => {
      cancelled = true;
    };
  }, [page?.previewRouteKey, basePreviewRoute?.slug]);

  const previewRoute = useMemo(() => {
    if (!basePreviewRoute) return undefined;
    return routeOverrides ? { ...basePreviewRoute, ...routeOverrides } : basePreviewRoute;
  }, [basePreviewRoute, routeOverrides]);

  // The one FAQ for this page: the visible list and the FAQPage JSON-LD both use
  // it. Same precedence as `seoPageBlocks` in page-docs.ts.
  const faqItems = [page?.faq, previewRoute?.faq, guide?.faq].find((f) => f?.length);

  const jsonLd = useMemo(() => {
    if (!page) return {};
    const graph: unknown[] = [
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: page.title,
        description,
        url: getSeoUrl(page.path),
        isPartOf: {
          "@type": "WebSite",
          name: "TrainPace",
          url: "https://trainpace.com/",
        },
      },
      buildBreadcrumbJsonLd(page.path, page.h1),
    ];

    if (page.howTo) {
      graph.push({
        "@context": "https://schema.org",
        "@type": "HowTo",
        name: page.howTo.name,
        description: page.howTo.description,
        totalTime: "PT5M",
        tool: {
          "@type": "HowToTool",
          name: "TrainPace",
        },
        step: page.howTo.steps.map((s: { name: string; text: string }, idx: number) => ({
          "@type": "HowToStep",
          position: idx + 1,
          name: s.name,
          text: s.text,
        })),
      });
    }

    if (faqItems?.length) {
      graph.push({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqItems.map((q: { question: string; answer: string }) => ({
          "@type": "Question",
          name: q.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: q.answer,
          },
        })),
      });
    }

    return {
      "@context": "https://schema.org",
      "@graph": graph,
    };
  }, [page, faqItems, description]);

  if (!page) return <Navigate to="/" replace />;

  const relatedLinks = getRelatedLinks(page);

  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-50 via-white to-orange-50">
      <Helmet>
        <title>{page.title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={page.canonicalUrl ?? getSeoUrl(page.path)} />
        <meta property="og:title" content={page.title} />
        <meta property="og:description" content={description} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={getSeoUrl(page.path)} />
        <meta property="og:image" content="https://trainpace.com/landing-page-2025.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={page.title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content="https://trainpace.com/landing-page-2025.png" />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>

      <section className="px-4 sm:px-6 pt-10 pb-8">
        <div className="max-w-5xl mx-auto">
          <div className="inline-flex items-center rounded-full border border-orange-200 bg-white/80 px-4 py-2 text-sm font-semibold text-orange-800">
            Race Prep Page
          </div>
          <h1 className="mt-4 text-4xl sm:text-5xl font-bold tracking-tight text-gray-900">
            {page.h1}
          </h1>
          <p className="mt-4 text-lg text-gray-700">{page.intro}</p>
          <div className="mt-6 grid gap-2">
            {page.bullets.map((b: string) => (
              <div
                key={b}
                className="rounded-lg bg-white/70 border border-orange-100 px-4 py-3 text-gray-800"
              >
                {b}
              </div>
            ))}
          </div>
        </div>
      </section>

      {previewRoute && (
        <section className="px-4 sm:px-6 pb-10">
          <div className="max-w-5xl mx-auto">
            <div className="rounded-3xl border border-orange-100 bg-white/70 overflow-hidden">
              <div className="p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-orange-800">
                      Featured Course Data
                    </div>
                    <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-gray-900">
                      {previewRoute.name}
                    </h2>
                    <p className="mt-2 text-gray-700">
                      {previewRoute.city}, {previewRoute.country} - {previewRoute.raceDate}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <a
                      href={`/preview-route/${page.previewRouteKey}`}
                      className="inline-flex items-center rounded-lg bg-gray-900 px-4 py-2 text-white font-semibold hover:bg-black transition-colors"
                    >
                      Full Course Page
                    </a>
                    <a
                      href={previewRoute.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center rounded-lg border border-orange-200 bg-white px-4 py-2 text-orange-900 font-semibold hover:bg-orange-50 transition-colors"
                    >
                      Official Site
                    </a>
                  </div>
                </div>

                <p className="mt-4 text-gray-700 leading-relaxed">
                  {previewRoute.description}
                </p>

                <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-2xl border border-orange-100 bg-white p-4">
                    <div className="text-xs font-semibold text-gray-500">Distance</div>
                    <div className="mt-1 text-lg font-bold text-gray-900">
                      {previewRoute.distance.toFixed(2)} km
                    </div>
                  </div>
                  <div className="rounded-2xl border border-orange-100 bg-white p-4">
                    <div className="text-xs font-semibold text-gray-500">Elevation Gain</div>
                    <div className="mt-1 text-lg font-bold text-gray-900">
                      {Math.round(previewRoute.elevationGain)} m
                    </div>
                  </div>
                  <div className="rounded-2xl border border-orange-100 bg-white p-4">
                    <div className="text-xs font-semibold text-gray-500">Elevation Loss</div>
                    <div className="mt-1 text-lg font-bold text-gray-900">
                      {Math.round(previewRoute.elevationLoss)} m
                    </div>
                  </div>
                  <div className="rounded-2xl border border-orange-100 bg-white p-4">
                    <div className="text-xs font-semibold text-gray-500">Start / Finish</div>
                    <div className="mt-1 text-lg font-bold text-gray-900">
                      {Math.round(previewRoute.startElevation)}m - {Math.round(previewRoute.endElevation)}m
                    </div>
                  </div>
                </div>
                {page.previewRouteKey && isMeasuredCourse(page.previewRouteKey) && (
                  <p className="mt-2 text-xs text-gray-500">Gain and loss: {COURSE_ELEVATION_NOTE}</p>
                )}
              </div>

              <div className="border-t border-orange-100 bg-white">
                <StaticRouteMap
                  routePoints={previewRoute.thumbnailPoints}
                  routeName={previewRoute.name}
                  height="320px"
                  lineColor="#c2410c"
                  lineWidth={4}
                  showStartEnd={true}
                  awaitingPoints={pointsPending}
                  alt={`${previewRoute.name} course map — ${previewRoute.city}, ${previewRoute.country}`}
                />
              </div>
            </div>

            <div className="mt-6 space-y-6">
              {previewRoute.paceStrategy && (
                <RacePacing
                  strategy={{
                    summary: previewRoute.paceStrategy.summary,
                    segments: previewRoute.paceStrategy.segments.map((seg) => ({
                      section: milesLabel(seg.miles),
                      terrain: seg.terrain,
                      advice: seg.advice,
                    })),
                  }}
                />
              )}

              {(previewRoute.tips?.length || previewRoute.fuelingNotes) && (
                <div className="grid gap-6 lg:grid-cols-2">
                  {previewRoute.tips?.length ? <RaceTips tips={previewRoute.tips} /> : null}
                  {previewRoute.fuelingNotes ? (
                    <RaceFuelingNote note={previewRoute.fuelingNotes} />
                  ) : null}
                </div>
              )}

              {faqItems && <RaceFaq items={faqItems} />}
            </div>
          </div>
        </section>
      )}

      {!previewRoute && guide && <RaceGuideSection guide={guide} faq={faqItems} />}

      {!previewRoute && !guide && faqItems && (
        <section className="px-4 sm:px-6 pb-10">
          <div className="max-w-5xl mx-auto">
            <RaceFaq items={faqItems} />
          </div>
        </section>
      )}

      {page?.previewRouteKey && (
        <section className="px-4 sm:px-6 pb-6">
          <div className="max-w-5xl mx-auto">
            <a
              href={`/simulate?course=${page.previewRouteKey}`}
              className="flex items-center justify-between rounded-2xl border border-blue-100 bg-blue-50/60 hover:bg-blue-50 transition-colors p-5"
            >
              <div>
                <div className="text-sm font-semibold text-blue-700">Race Simulator</div>
                <div className="mt-1 text-lg font-bold text-gray-900">
                  Simulate your {previewRoute?.name ?? "race"} pacing strategy
                </div>
                <p className="mt-1 text-gray-600 text-sm">
                  Get a split-by-split plan adjusted for the course elevation — see exactly where your pace will slow and where you can push.
                </p>
              </div>
              <svg className="shrink-0 ml-4 text-blue-500" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </a>
          </div>
        </section>
      )}

      {page.howTo && (
        <section className="px-4 sm:px-6 pt-4 pb-8">
          <div className="max-w-5xl mx-auto">
            <RaceHowTo howTo={page.howTo} />
          </div>
        </section>
      )}

      <section className="px-4 sm:px-6 pb-16">
        <div className="max-w-5xl mx-auto grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <a
            href="/calculator"
            className="rounded-2xl border border-emerald-100 bg-white/70 p-6 hover:bg-white transition-colors"
          >
            <div className="text-sm font-semibold text-emerald-700">Pacing</div>
            <div className="mt-2 text-lg font-bold text-gray-900">
              Training paces
            </div>
            <p className="mt-2 text-gray-700 text-sm">
              Convert any race time into Easy, Tempo, and Interval zones.
            </p>
          </a>

          <a
            href="/plan"
            className="rounded-2xl border border-emerald-100 bg-white/70 p-6 hover:bg-white transition-colors"
          >
            <div className="text-sm font-semibold text-emerald-700">Training</div>
            <div className="mt-2 text-lg font-bold text-gray-900">
              Build a training plan
            </div>
            <p className="mt-2 text-gray-700 text-sm">
              8–20 week periodized plan with daily workouts and pace zones.
            </p>
          </a>

          <a
            href="/fuel"
            className="rounded-2xl border border-amber-100 bg-white/70 p-6 hover:bg-white transition-colors"
          >
            <div className="text-sm font-semibold text-amber-700">Fueling</div>
            <div className="mt-2 text-lg font-bold text-gray-900">
              Gel schedule
            </div>
            <p className="mt-2 text-gray-700 text-sm">
              Estimate carbs/hour, total carbs, and how many gels to carry.
            </p>
          </a>

          <a
            href="/elevation-finder"
            className="rounded-2xl border border-emerald-100 bg-white/70 p-6 hover:bg-white transition-colors"
          >
            <div className="text-sm font-semibold text-emerald-700">Course</div>
            <div className="mt-2 text-lg font-bold text-gray-900">
              Elevation analysis
            </div>
            <p className="mt-2 text-gray-700 text-sm">
              Upload a GPX to see elevation gain, grades, and key climbs.
            </p>
          </a>
        </div>
      </section>

      {relatedLinks.length > 0 && (
        <section className="px-4 sm:px-6 pb-16">
          <div className="max-w-5xl mx-auto">
            <SeoLinkList title="Related" links={relatedLinks} />
          </div>
        </section>
      )}
    </div>
  );
}
