import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import ReactGA from "react-ga4";
import { ToastAction } from "@/components/ui/toast";
import { useAuth } from "@/features/auth/AuthContext";
import { toast } from "@/hooks/use-toast";
import { db } from "@/lib/firebase";
import {
  PENDING_SAVES,
  clearPendingSave,
  readPendingSave,
  type PendingSaveKind,
} from "@/lib/pendingSave";

/** Saves the plan a guest asked to keep, once they are back and signed in. */
export function usePendingSave(kind: PendingSaveKind) {
  const { user } = useAuth();
  const uid = user?.uid;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requested = searchParams.get("savePlan") === "true";
  const [attempt, setAttempt] = useState(0);
  const inFlight = useRef(false);
  const mounted = useRef(true);
  const dismissError = useRef<(() => void) | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      // Its "Try again" button only works while this page is open.
      dismissError.current?.();
    };
  }, []);

  useEffect(() => {
    if (!uid || !requested || inFlight.current) return;
    const pending = readPendingSave(kind);
    if (!pending) return;

    const { collection, label, gaCategory } = PENDING_SAVES[kind];
    const savePending = async () => {
      inFlight.current = true;
      try {
        // No read first: the rules deny a get on a doc that does not exist yet.
        await setDoc(doc(db, collection, pending.id), {
          ...pending.data,
          userId: uid,
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        console.error(`Failed to save pending ${label}:`, error);
        // The plan stays in sessionStorage, so a retry or a reload can save it.
        if (mounted.current) {
          dismissError.current = toast({
            title: `Your ${label} isn't saved yet`,
            description: "We kept it in this tab. Check your connection and try again.",
            variant: "destructive",
            action: (
              <ToastAction altText="Try again" onClick={() => setAttempt((n) => n + 1)}>
                Try again
              </ToastAction>
            ),
          }).dismiss;
        }
        return;
      } finally {
        inFlight.current = false;
      }

      clearPendingSave(kind, pending.id);
      ReactGA.event({ category: gaCategory, action: "Pending Plan Auto-Saved" });
      if (!mounted.current) return;
      toast({
        title: "Welcome! 🎉",
        description: `Your ${label} has been saved to your dashboard.`,
      });
      navigate("/dashboard");
    };

    void savePending();
  }, [uid, requested, kind, attempt, navigate]);
}
