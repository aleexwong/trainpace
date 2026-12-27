import { lazy, Suspense } from "react";
import { ArrowRight, Check, Map, Zap } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { STATIC_PAGE_TITLES } from "@/lib/seo/titles";
import { HeroTopo } from "./HeroTopo";
import { Button } from "./LandingButton";

// Everything below the hero, in its own chunk so the hero paints without
// waiting for the feature shots and the SEO page config behind the links.
const LandingSections = lazy(() => import("./LandingSections"));

const Hero = () => {
  const navigate = useNavigate();

  const scrollToFeatures = () => {
    const featuresSection = document.getElementById("features");
    if (featuresSection) {
      featuresSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden bg-slate-50">
      {/* Animated topo-map backdrop; the gradient keeps the copy column legible on narrow screens */}
      <HeroTopo />
      <div className="absolute inset-0 bg-gradient-to-r from-slate-50 via-slate-50/70 to-transparent" />
      {/* Abstract Background Shapes */}
      <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 bg-emerald-100 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob"></div>
      <div className="absolute top-0 left-0 -ml-20 -mt-20 w-96 h-96 bg-blue-100 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob animation-delay-2000"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-8 items-center">
          {/* Copy */}
          <div className="max-w-2xl">
            <div className="inline-flex items-center space-x-2 bg-white rounded-full px-4 py-1.5 shadow-sm border border-emerald-100 mb-6">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500"></span>
              <span className="text-sm font-semibold text-emerald-800">
                Made for runners by a runner
              </span>
            </div>
            {/* font-bold, not extrabold: Space Grotesk tops out at 700 and
                font-synthesis is off, so 800 silently renders as 700 anyway. */}
            <h1 className="text-4xl lg:text-6xl font-bold text-slate-900 tracking-tight leading-[1.1] mb-6">
              Train Smarter. <br />
              <span className="text-emerald-600">Race Faster.</span>
            </h1>
            <p className="text-lg text-slate-600 mb-8 leading-relaxed max-w-lg">
              Science-backed pace zones, real-world course analysis, and
              personalized race fueling strategies. Used by runners who want
              results without expensive coaching.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                variant="primary"
                size="lg"
                icon={ArrowRight}
                onClick={() => navigate("/calculator")}
              >
                Get Started
              </Button>
              <Button variant="secondary" size="lg" onClick={scrollToFeatures}>
                See How It Works
              </Button>
            </div>

            <div className="mt-8 flex items-center space-x-6 text-sm text-slate-500">
              <span className="flex items-center">
                <Check className="w-4 h-4 text-emerald-500 mr-2" /> No credit
                card
              </span>
              <span className="flex items-center">
                <Check className="w-4 h-4 text-emerald-500 mr-2" /> No account
                needed
              </span>
            </div>
          </div>

          {/* Visual / Dashboard Mockup */}
          <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
            <div
              className="relative rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden cursor-pointer hover:shadow-emerald-200 hover:border-emerald-300 transition-all duration-200 group"
              onClick={() => navigate("/race")}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && navigate("/race")}
              role="link"
              tabIndex={0}
              aria-label="Browse race courses"
            >
              <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center space-x-2">
                <div className="w-3 h-3 rounded-full bg-red-400"></div>
                <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                <div className="w-3 h-3 rounded-full bg-green-400"></div>
                <div className="ml-4 text-xs text-slate-400 font-mono group-hover:text-emerald-600 transition-colors">
                  trainpace.com/race
                </div>
              </div>
              <div className="p-6 grid gap-6">
                {/* Mock UI Elements - Race page preview */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <div className="text-sm text-slate-500 font-medium">
                      Race Courses
                    </div>
                    <div className="text-2xl font-bold text-slate-900">
                      Boston Marathon{" "}
                    </div>
                  </div>
                  <div className="h-10 w-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
                    <Map size={20} />
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between text-sm font-medium">
                    <span className="text-slate-600">
                      Race Course Elevation
                    </span>
                    <span className="text-orange-500">Rolling Hills</span>
                  </div>
                  <div className="h-24 w-full bg-slate-50 rounded-lg border border-slate-100 relative flex items-end px-2 pb-2 gap-1 overflow-hidden">
                    {/* Fake elevation bars */}
                    {[
                      4, 6, 3, 8, 12, 5, 3, 7, 9, 12, 8, 5, 3, 4, 6, 8, 10, 14,
                      8, 6, 4, 2, 4, 6,
                    ].map((h, i) => (
                      <div
                        key={i}
                        className="flex-1 bg-emerald-200 rounded-t-sm"
                        style={{ height: `${h * 6}%` }}
                      ></div>
                    ))}
                  </div>
                </div>

                <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
                  <div className="flex items-start gap-3">
                    <Zap className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-blue-900 text-sm">
                        Fueling Strategy
                      </h4>
                      <p className="text-xs text-blue-700 mt-1">
                        Take 1 gel every 40 mins. Target 50g carbs/hr.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating Card */}
            <div className="absolute top-full -mt-3 -left-6 bg-white p-4 rounded-xl shadow-xl border border-slate-100 max-w-xs hidden sm:block animate-bounce-slow">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 bg-slate-900 rounded-full flex items-center justify-center text-white font-bold">
                  AW
                </div>
                <div>
                  <p className="text-xs text-slate-500">Founder's PB</p>
                  <p className="text-sm font-bold text-slate-900">
                    3:01 → <span className="text-emerald-600">2:06 (HM)</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default function LandingPage() {
  return (
    <>
      <Helmet>
        <title>{STATIC_PAGE_TITLES["/"]}</title>
        <meta
          name="description"
          content="Free VDOT running calculator, elevation analysis, and marathon fuel planner. Get science-based training paces from Jack Daniels' formula. No account needed."
        />
        <link rel="canonical" href="https://trainpace.com/" />
        {/* Open Graph */}
        <meta property="og:title" content="TrainPace – Free VDOT Running Calculator & Training Tools" />
        <meta property="og:description" content="Free VDOT running calculator, elevation analysis, and marathon fuel planner. Get science-based training paces from Jack Daniels' formula." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://trainpace.com/" />
        <meta property="og:image" content="https://trainpace.com/landing-page-2025.png" />
        <meta property="og:site_name" content="TrainPace" />
        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="TrainPace – Free VDOT Running Calculator & Training Tools" />
        <meta name="twitter:description" content="Free VDOT running calculator, elevation analysis, and marathon fuel planner. Science-based training tools for runners." />
        <meta name="twitter:image" content="https://trainpace.com/landing-page-2025.png" />
        {/* Structured Data */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "TrainPace",
            url: "https://trainpace.com",
            applicationCategory: "HealthApplication",
            operatingSystem: "Any",
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            description:
              "Free running tools including VDOT calculator, pace zones, course elevation analysis, and race-day fueling strategy.",
          })}
        </script>
      </Helmet>
      <div className="font-sans text-slate-900 antialiased selection:bg-emerald-100 selection:text-emerald-900">
        <Hero />
        <Suspense fallback={null}>
          <LandingSections />
        </Suspense>
      </div>
    </>
  );
}
