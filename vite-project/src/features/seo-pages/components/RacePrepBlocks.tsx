/**
 * Content blocks shared by every /race/* page, whether the race has GPX course
 * data or a researched guide. `src/lib/llm/page-docs.ts` renders the same data
 * into the prerendered HTML and Markdown: keep the titles and order the same.
 */
import type { SeoFaqItem, SeoPageConfig } from "../types";
import type { RaceGuide } from "../raceGuides";

export function RacePacing({
  name,
  strategy,
}: {
  name: string;
  strategy: RaceGuide["paceStrategy"];
}) {
  return (
    <div className="rounded-3xl border border-orange-100 bg-white/70 p-6 sm:p-8 text-left">
      <h2 className="text-2xl font-bold text-gray-900">{name} pacing strategy</h2>
      <p className="mt-3 text-gray-700 leading-relaxed">{strategy.summary}</p>
      <ul className="mt-6 space-y-5">
        {strategy.segments.map((seg) => (
          <li key={seg.section} className="sm:flex sm:gap-6">
            <div className="sm:w-48 shrink-0">
              <div className="font-bold text-gray-900">{seg.section}</div>
              <div className="text-sm text-orange-800">{seg.terrain}</div>
            </div>
            <p className="mt-1 sm:mt-0 text-gray-700">{seg.advice}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RaceTips({ tips }: { tips: string[] }) {
  return (
    <div className="rounded-2xl border border-orange-100 bg-white p-6 text-left">
      <h2 className="text-lg font-bold text-gray-900">Race-day tips</h2>
      <ul className="mt-3 space-y-2 list-disc pl-5 text-gray-700">
        {tips.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}

export function RaceFuelingNote({ note }: { note: string }) {
  return (
    <div className="rounded-2xl border border-orange-100 bg-white p-6 text-left">
      <h2 className="text-lg font-bold text-gray-900">Fueling notes</h2>
      <p className="mt-3 text-gray-700 leading-relaxed">{note}</p>
      <a
        href="/fuel"
        className="mt-4 inline-flex items-center rounded-lg bg-amber-700 px-4 py-2 text-white font-semibold hover:bg-amber-800 transition-colors"
      >
        Build a Fuel Plan
      </a>
    </div>
  );
}

export function RaceFaq({ items }: { items: SeoFaqItem[] }) {
  return (
    <section aria-labelledby="race-faq" className="text-left">
      <h2 id="race-faq" className="text-2xl font-bold text-gray-900 mb-4">
        Frequently asked questions
      </h2>
      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.question}
            className="rounded-xl bg-white/80 border border-orange-100 p-5"
          >
            <h3 className="font-semibold text-gray-900">{item.question}</h3>
            <p className="mt-2 text-gray-700">{item.answer}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function RaceHowTo({ howTo }: { howTo: NonNullable<SeoPageConfig["howTo"]> }) {
  return (
    <section aria-labelledby="race-how-to" className="text-left">
      <h2 id="race-how-to" className="text-2xl font-bold text-gray-900">
        {howTo.name}
      </h2>
      <p className="mt-3 text-gray-700">{howTo.description}</p>
      <ol className="mt-4 list-decimal pl-6 space-y-3 text-gray-700">
        {howTo.steps.map((step) => (
          <li key={step.name}>
            <strong>{step.name}:</strong> {step.text}
          </li>
        ))}
      </ol>
    </section>
  );
}
