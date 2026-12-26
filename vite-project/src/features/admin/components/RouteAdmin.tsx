import { useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { ADMIN_ROUTES_TITLE } from "@/lib/seo/titles";
import { BASE_URL } from "@/lib/seo/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRouteAdmin } from "../hooks/useRouteAdmin";

export default function RouteAdmin() {
  const { isAdmin, rows, error, saveRoute, saveDate, reset, fillLinks } =
    useRouteAdmin();
  const [linksFilled, setLinksFilled] = useState<number | null>(null);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const run = async (key: string, action: () => Promise<void>) => {
    setBusy(key);
    try {
      await action();
      setInputs((i) => ({ ...i, [key]: "" }));
    } catch {
      // the hook surfaces the error
    } finally {
      setBusy(null);
    }
  };

  const setInput = (id: string, v: string) =>
    setInputs((i) => ({ ...i, [id]: v }));

  return (
    <div className="max-w-4xl mx-auto p-6 text-left">
      <Helmet>
        <title>{ADMIN_ROUTES_TITLE}</title>
        <meta name="robots" content="noindex, nofollow" />
        <link rel="canonical" href={`${BASE_URL}/admin/routes`} />
      </Helmet>
      <h1 className="text-2xl font-bold mb-2">Race routes</h1>
      {error && <p className="text-red-600 mb-4">{error}</p>}
      {isAdmin === null && <p className="text-gray-500">Checking access…</p>}
      {isAdmin === false && <p>Not an admin.</p>}
      {isAdmin && (
        <>
          <p className="text-sm text-gray-600 mb-4">
            Paste an ElevationFinder URL or gpx_uploads doc ID to repoint a
            race, or type its next race date (shown as written, e.g. "April
            19, 2027"). Changes go live without a deploy.{" "}
            <Link to="/elevation-finder" className="underline">
              Upload a GPX
            </Link>
          </p>
          <div className="border rounded p-3 mb-4">
            <p className="text-sm text-gray-600 mb-2">
              Run this once, right after you publish the Firestore rules that
              stop public listing. Older shared links do not open until it is
              done. It is safe to run again.
            </p>
            <Button
              type="button"
              variant="outline"
              disabled={busy === "links"}
              onClick={() =>
                run("links", async () => setLinksFilled(await fillLinks()))
              }
            >
              Keep older route links working
            </Button>
            {linksFilled !== null && (
              <p role="status" className="text-sm mt-2">
                Done. Older links covered: {linksFilled}.
              </p>
            )}
          </div>
          <ul className="space-y-4">
            {rows.map((r) => (
              <li key={r.key} className="border rounded p-3">
                <div className="flex flex-wrap items-baseline gap-2">
                  <Link
                    to={`/preview-route/${r.key}`}
                    className="font-semibold underline"
                  >
                    {r.name}
                  </Link>
                  <span className="text-xs text-gray-500">{r.key}</span>
                  <Link
                    to={`/elevation-finder/${r.effectiveId}`}
                    className="text-sm font-mono underline"
                  >
                    {r.effectiveId}
                  </Link>
                  <span className="text-xs">
                    {r.routeOverridden ? "override" : "bundled"}
                  </span>
                </div>
                <OverrideForm
                  id={`${r.key}:route`}
                  label={`New route for ${r.name}`}
                  placeholder="ElevationFinder URL or doc ID"
                  overridden={r.routeOverridden}
                  value={inputs[`${r.key}:route`] ?? ""}
                  busy={busy === `${r.key}:route`}
                  onChange={setInput}
                  onSave={(v) => run(`${r.key}:route`, () => saveRoute(r.key, v))}
                  onReset={() => run(`${r.key}:route`, () => reset(r.key, "docId"))}
                />
                <p className="text-sm mt-3">
                  Race date: <strong>{r.effectiveDate}</strong>{" "}
                  <span className="text-xs">
                    {r.dateOverridden ? "override" : "bundled"}
                  </span>
                </p>
                <OverrideForm
                  id={`${r.key}:date`}
                  label={`New race date for ${r.name}`}
                  placeholder="e.g. April 19, 2027"
                  overridden={r.dateOverridden}
                  value={inputs[`${r.key}:date`] ?? ""}
                  busy={busy === `${r.key}:date`}
                  onChange={setInput}
                  onSave={(v) => run(`${r.key}:date`, () => saveDate(r.key, v))}
                  onReset={() => run(`${r.key}:date`, () => reset(r.key, "raceDate"))}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function OverrideForm(props: {
  id: string;
  label: string;
  placeholder: string;
  overridden: boolean;
  value: string;
  busy: boolean;
  onChange: (id: string, value: string) => void;
  onSave: (value: string) => void;
  onReset: () => void;
}) {
  return (
    <form
      className="flex gap-2 mt-2"
      onSubmit={(e) => {
        e.preventDefault();
        props.onSave(props.value);
      }}
    >
      <Input
        aria-label={props.label}
        placeholder={props.placeholder}
        maxLength={200}
        value={props.value}
        onChange={(e) => props.onChange(props.id, e.target.value)}
      />
      <Button type="submit" disabled={props.busy || !props.value.trim()}>
        Save
      </Button>
      {props.overridden && (
        <Button
          type="button"
          variant="outline"
          disabled={props.busy}
          onClick={props.onReset}
        >
          Reset to bundled
        </Button>
      )}
    </form>
  );
}
