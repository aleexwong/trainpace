import { useState, useEffect, useCallback } from "react";
import { collection, query, where, getDocsFromServer, orderBy, deleteDoc, doc } from "firebase/firestore";
import { db } from "../../../lib/firebase";
import type { TrainingPlan } from "../../plan/types";

export function useTrainingPlans(userId: string | undefined) {
  const [trainingPlans, setTrainingPlans] = useState<TrainingPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPlans = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const q = query(
        collection(db, "user_training_plans"),
        where("userId", "==", userId),
        orderBy("createdAt", "desc")
      );
      // Not getDocs: offline, that returns an empty list instead of an error.
      const snapshot = await getDocsFromServer(q);
      const plans = snapshot.docs.map((d) => ({ id: d.id, ...d.data() })) as TrainingPlan[];
      setTrainingPlans(plans);
    } catch (_e) {
      setError("Your training plans could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { loadPlans(); }, [loadPlans]);

  const removePlan = useCallback(async (planId: string) => {
    await deleteDoc(doc(db, "user_training_plans", planId));
    setTrainingPlans((prev) => prev.filter((p) => p.id !== planId));
  }, []);

  return { trainingPlans, loading, error, reload: loadPlans, removePlan };
}
