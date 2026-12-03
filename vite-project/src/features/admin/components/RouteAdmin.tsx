import { useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { ADMIN_ROUTES_TITLE } from "@/lib/seo/titles";
import { BASE_URL } from "@/lib/seo/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRouteAdmin } from "../hooks/useRouteAdmin";

export default function RouteAdmin() {
  const { isAdmin, rows, error, save, reset } = useRouteAdmin();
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
            race.{" "}
            <Link to="/elevation-finder" className="underline">
              Upload a GPX
            </Link>
          </p>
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
                    {r.overridden ? "override" : "bundled"}
                  </span>
                </div>
                <form
                  className="flex gap-2 mt-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(r.key, () => save(r.key, inputs[r.key] ?? ""));
                  }}
                >
                  <Input
                    aria-label={`New route for ${r.name}`}
                    placeholder="ElevationFinder URL or doc ID"
                    value={inputs[r.key] ?? ""}
                    onChange={(e) =>
                      setInputs((i) => ({ ...i, [r.key]: e.target.value }))
                    }
                  />
                  <Button
                    type="submit"
                    disabled={busy === r.key || !inputs[r.key]?.trim()}
                  >
                    Save
                  </Button>
                  {r.overridden && (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy === r.key}
                      onClick={() => run(r.key, () => reset(r.key))}
                    >
                      Reset to bundled
                    </Button>
                  )}
                </form>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
