import { useState, useEffect, useCallback } from "react";
import {
  collection,
  query,
  where,
  getDocsFromServer,
  orderBy,
} from "firebase/firestore";
import { db } from "../../../lib/firebase";
import { FuelPlan } from "../types";

export function useFuelPlans(userId: string | undefined) {
  const [fuelPlans, setFuelPlans] = useState<FuelPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFuelPlans = useCallback(async () => {
    if (!userId) return;

    try {
      setLoading(true);
      setError(null);
      const fuelPlansQuery = query(
        collection(db, "user_fuel_plans"),
        where("userId", "==", userId),
        orderBy("createdAt", "desc")
      );

      // Not getDocs: offline, that returns an empty list instead of an error.
      const snapshot = await getDocsFromServer(fuelPlansQuery);
      const plans = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as FuelPlan[];

      setFuelPlans(plans);
    } catch (err) {
      console.error("Error loading fuel plans:", err);
      setError("Your fuel plans could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    loadFuelPlans();
  }, [userId, loadFuelPlans]);

  const removeFuelPlan = (planId: string) => {
    setFuelPlans((prev) => prev.filter((p) => p.id !== planId));
  };

  return { fuelPlans, loading, error, reload: loadFuelPlans, removeFuelPlan };
}
