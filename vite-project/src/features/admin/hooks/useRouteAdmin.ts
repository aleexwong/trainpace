import { useEffect, useState } from "react";
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/features/auth/AuthContext";
import { getCurrentDocumentId } from "@/config/routes";
import { resolveRouteDoc } from "@/features/elevation/hooks/useRouteLoader";
import marathonData from "@/data/marathon-data.json";
import { fillRouteLinks } from "../fillRouteLinks";

const races = Object.entries(
  marathonData as Record<string, { name: string; slug: string; raceDate: string }>
).map(([key, r]) => ({
  key,
  name: r.name,
  bundledId: getCurrentDocumentId(r.slug),
  bundledDate: r.raceDate,
}));

type Override = { docId?: string; raceDate?: string };
type Field = keyof Override;

/** Last path segment of a pasted ElevationFinder URL, or the input itself. */
function lastSegment(input: string): string {
  return (
    input.trim().split(/[?#]/)[0].replace(/\/+$/, "").split("/").pop() ?? ""
  );
}

export function useRouteAdmin() {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [overrides, setOverrides] = useState<Record<string, Override>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, "admins", user.uid))
      .then(async (snap) => {
        setIsAdmin(snap.exists());
        if (!snap.exists()) return;
        const all = await getDocs(collection(db, "race_routes"));
        setOverrides(
          Object.fromEntries(
            all.docs.map((d) => {
              const { docId, raceDate } = d.data();
              return [d.id, { docId, raceDate } as Override];
            })
          )
        );
      })
      .catch((e) => {
        setIsAdmin(false);
        setError((e as Error).message);
      });
  }, [user]);

  // Each action throws on failure so the caller can keep the input.
  const attempt = async (fn: () => Promise<void>) => {
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
      throw e;
    }
  };

  const write = async (raceKey: string, field: Field, value: string) => {
    if (!user) throw new Error("Not signed in");
    await setDoc(
      doc(db, "race_routes", raceKey),
      { [field]: value, updatedAt: serverTimestamp(), updatedBy: user.uid },
      { merge: true }
    );
    setOverrides((o) => ({ ...o, [raceKey]: { ...o[raceKey], [field]: value } }));
  };

  const saveRoute = (raceKey: string, input: string) =>
    attempt(async () => {
      const param = lastSegment(input);
      const found = param ? await resolveRouteDoc(param) : null;
      if (!found) throw new Error(`No gpx_uploads doc matches "${input}"`);
      await write(raceKey, "docId", found.id);
    });

  const saveDate = (raceKey: string, input: string) =>
    attempt(() => write(raceKey, "raceDate", input.trim()));

  // Back to the bundled value for one field; drops the doc when nothing is left.
  const reset = (raceKey: string, field: Field) =>
    attempt(async () => {
      if (!user) throw new Error("Not signed in");
      const rest = { ...overrides[raceKey] };
      delete rest[field];
      const ref = doc(db, "race_routes", raceKey);
      if (rest.docId || rest.raceDate) {
        await setDoc(
          ref,
          { [field]: deleteField(), updatedAt: serverTimestamp(), updatedBy: user.uid },
          { merge: true }
        );
      } else {
        await deleteDoc(ref);
      }
      setOverrides((o) => ({ ...o, [raceKey]: rest }));
    });

  const fillLinks = async () => {
    let count = 0;
    await attempt(async () => {
      count = await fillRouteLinks(db);
    });
    return count;
  };

  const rows = races.map((r) => ({
    ...r,
    effectiveId: overrides[r.key]?.docId ?? r.bundledId,
    routeOverridden: !!overrides[r.key]?.docId,
    effectiveDate: overrides[r.key]?.raceDate ?? r.bundledDate,
    dateOverridden: !!overrides[r.key]?.raceDate,
  }));

  return { isAdmin, rows, error, saveRoute, saveDate, reset, fillLinks };
}
