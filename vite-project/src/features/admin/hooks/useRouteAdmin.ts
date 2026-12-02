import { useEffect, useState } from "react";
import {
  collection,
  deleteDoc,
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

const races = Object.entries(
  marathonData as Record<string, { name: string; slug: string }>
).map(([key, r]) => ({
  key,
  name: r.name,
  bundledId: getCurrentDocumentId(r.slug),
}));

/** Last path segment of a pasted ElevationFinder URL, or the input itself. */
function lastSegment(input: string): string {
  return (
    input.trim().split(/[?#]/)[0].replace(/\/+$/, "").split("/").pop() ?? ""
  );
}

export function useRouteAdmin() {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, "admins", user.uid))
      .then(async (snap) => {
        setIsAdmin(snap.exists());
        if (!snap.exists()) return;
        const all = await getDocs(collection(db, "race_routes"));
        setOverrides(
          Object.fromEntries(all.docs.map((d) => [d.id, d.data().docId as string]))
        );
      })
      .catch((e) => {
        setIsAdmin(false);
        setError((e as Error).message);
      });
  }, [user]);

  // Throws on failure so the caller can keep the input for another try.
  const save = async (raceKey: string, input: string) => {
    setError(null);
    try {
      if (!user) throw new Error("Not signed in");
      const param = lastSegment(input);
      const found = param ? await resolveRouteDoc(param) : null;
      if (!found) throw new Error(`No gpx_uploads doc matches "${input}"`);
      await setDoc(doc(db, "race_routes", raceKey), {
        docId: found.id,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      });
      setOverrides((o) => ({ ...o, [raceKey]: found.id }));
    } catch (e) {
      setError((e as Error).message);
      throw e;
    }
  };

  const reset = async (raceKey: string) => {
    setError(null);
    try {
      await deleteDoc(doc(db, "race_routes", raceKey));
      setOverrides((o) => {
        const next = { ...o };
        delete next[raceKey];
        return next;
      });
    } catch (e) {
      setError((e as Error).message);
      throw e;
    }
  };

  const rows = races.map((r) => ({
    ...r,
    effectiveId: overrides[r.key] ?? r.bundledId,
    overridden: r.key in overrides,
  }));

  return { isAdmin, rows, error, save, reset };
}
