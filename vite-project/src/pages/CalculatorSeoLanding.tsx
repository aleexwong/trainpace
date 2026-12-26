import { useMemo } from "react";
import { Helmet } from "react-helmet-async";
import { Navigate, useParams } from "react-router-dom";

import { PaceCalculatorV2 } from "@/features/pace-calculator";
import {
  calculatorLinks,
  calculatorSeoPageMap,
  comparisonLinks,
  paceGuideLinks,
  getRelatedLinks,
  getSeoUrl,
} from "@/features/seo-pages/seoPages";
import { SeoLinkList } from "@/components/seo/SeoLinkList";
import { goalPaceTables } from "@/features/seo-pages/goalPaceTables";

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
        name: "Pace Calculator",
        item: "https://trainpace.com/calculator",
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

export default function CalculatorSeoLanding() {
  const { seoSlug } = useParams();

  const page = seoSlug ? calculatorSeoPageMap.get(seoSlug) : undefined;

  const jsonLd = useMemo(() => {
    if (!page) return {};
    const graph: unknown[] = [
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: page.title,
        description: page.description,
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
        totalTime: "PT1M",
        tool: {
          "@type": "HowToTool",
          name: "TrainPace Pace Calculator",
        },
        step: page.howTo.steps.map((s, idx) => ({
          "@type": "HowToStep",
          position: idx + 1,
          name: s.name,
          text: s.text,
        })),
      });
    }

    if (page.faq?.length) {
      graph.push({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: page.faq.map((q) => ({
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
  }, [page]);

  if (!page) return <Navigate to="/calculator" replace />;

  const paceTables = goalPaceTables(page);

  const otherComparisons = comparisonLinks.filter((c) => c.slug !== page.slug);
  const showComparisons =
    otherComparisons.length < comparisonLinks.length && otherComparisons.length > 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-emerald-50">
      <Helmet>
        <title>{page.title}</title>
        <meta name="description" content={page.description} />
        <link rel="canonical" href={getSeoUrl(page.path)} />
        <meta property="og:title" content={page.title} />
        <meta property="og:description" content={page.description} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={getSeoUrl(page.path)} />
        <meta property="og:image" content="https://trainpace.com/landing-page-2025.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={page.title} />
        <meta name="twitter:description" content={page.description} />
        <meta name="twitter:image" content="https://trainpace.com/landing-page-2025.png" />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>

      <section className="px-4 sm:px-6 pt-10 pb-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-gray-900">
            {page.h1}
          </h1>
          <p className="mt-4 text-lg text-gray-700">{page.intro}</p>
          <div className="mt-6 grid gap-2">
            {page.bullets.map((b) => (
              <div
                key={b}
                className="rounded-lg bg-white/70 border border-emerald-100 px-4 py-3 text-gray-800"
              >
                {b}
              </div>
            ))}
          </div>
          <div className="mt-6">
            <a
              // Goal-time pages embed the calculator below with the goal filled in.
              href={paceTables.length ? "#calculator" : page.cta.href}
              className="inline-flex items-center rounded-lg bg-emerald-700 px-5 py-3 text-white font-semibold shadow hover:bg-emerald-800 transition-colors"
            >
              {page.cta.label}
            </a>
          </div>
        </div>
      </section>

      <section id="calculator" className="scroll-mt-20 px-4 sm:px-6 pb-16">
        <div className="max-w-7xl mx-auto">
          <PaceCalculatorV2
            seoMode="none"
            initialInputs={
              page.initialInputs?.distance
                ? { ...page.initialInputs, units: "km" }
                : undefined
            }
          />
        </div>
      </section>

      <section className="px-4 sm:px-6 pb-16">
        <div className="max-w-4xl mx-auto text-left space-y-8">
          {paceTables.length > 0 && (
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Pace chart and splits</h2>
              <div className="mt-4 grid gap-6 md:grid-cols-2 items-start">
                {paceTables.map((t) => (
                  <table key={t.caption} className="w-full bg-white border border-emerald-100 text-gray-800">
                    <caption className="pb-2 text-left text-gray-700">{t.caption}</caption>
                    <thead>
                      <tr className="border-b border-emerald-100">
                        {t.headers.map((h) => (
                          <th key={h} scope="col" className="px-3 py-2 text-left font-semibold">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="font-display tabular-nums">
                      {t.rows.map((row) => (
                        <tr key={row[0]} className="border-b border-emerald-50 last:border-0">
                          {row.map((cell, i) => (
                            <td key={i} className="px-3 py-2">{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ))}
              </div>
            </div>
          )}
          {page.howTo && (
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{page.howTo.name}</h2>
              <p className="mt-3 text-gray-700">{page.howTo.description}</p>
              <ol className="mt-4 list-decimal pl-6 space-y-3 text-gray-700">
                {page.howTo.steps.map((step) => (
                  <li key={step.name}><strong>{step.name}:</strong> {step.text}</li>
                ))}
              </ol>
            </div>
          )}
          {!!page.faq?.length && (
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Frequently asked questions</h2>
              <div className="mt-4 space-y-5">
                {page.faq.map((item) => (
                  <div key={item.question}>
                    <h3 className="text-lg font-semibold text-gray-900">{item.question}</h3>
                    <p className="mt-2 text-gray-700">{item.answer}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
          <SeoLinkList title="Related" links={getRelatedLinks(page)} />
          <nav aria-label="Pace calculators">
            <h2 className="text-2xl font-bold text-gray-900">Pace calculators</h2>
            <ul className="mt-4 space-y-2">
              {[...calculatorLinks, { href: "/vdot", label: "VDOT Calculator" }].filter((c) => c.href !== page.path).map((c) => (
                <li key={c.href}>
                  <a href={c.href} className="text-emerald-800 underline hover:text-emerald-950">{c.label}</a>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Pacing guides">
            <h2 className="text-2xl font-bold text-gray-900">More pacing guides</h2>
            <ul className="mt-4 space-y-2">
              {paceGuideLinks.filter((guide) => guide.href !== page.path).map((guide) => (
                <li key={guide.href}>
                  <a href={guide.href} className="text-emerald-800 underline hover:text-emerald-950">{guide.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>

      {showComparisons && (
        <section className="px-4 sm:px-6 pb-16">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold text-gray-900">
              Compare TrainPace with other apps
            </h2>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {otherComparisons.map((c) => (
                <a
                  key={c.slug}
                  href={c.path}
                  className="rounded-lg bg-white/70 border border-emerald-100 px-4 py-3 text-emerald-800 font-medium hover:bg-white hover:border-emerald-300 transition-colors"
                >
                  {c.label}
                </a>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
