import { useEffect } from "react";

/**
 * Microsoft Clarity loader.
 *
 * Clarity's AI Visibility > Citations dashboard only reports on projects whose
 * tag is installed on the site. The project ID comes from
 * VITE_CLARITY_PROJECT_ID (Vercel env), so nothing loads in dev, in previews
 * without the variable, or during prerender (effects don't run there).
 *
 * The CSP in vercel.json allows https://*.clarity.ms and https://c.bing.com,
 * per https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-csp
 */
const PROJECT_ID = import.meta.env.VITE_CLARITY_PROJECT_ID;

type ClarityQueue = ((...args: unknown[]) => void) & { q?: unknown[][] };

const Clarity = () => {
  useEffect(() => {
    if (!PROJECT_ID || !import.meta.env.PROD) return;
    if (!/^[a-z0-9]+$/i.test(PROJECT_ID)) return;
    if (document.getElementById("ms-clarity")) return;

    const w = window as unknown as { clarity?: ClarityQueue };
    if (!w.clarity) {
      const queue: ClarityQueue = (...args: unknown[]) => {
        (queue.q = queue.q || []).push(args);
      };
      w.clarity = queue;
    }

    const script = document.createElement("script");
    script.id = "ms-clarity";
    script.async = true;
    script.src = `https://www.clarity.ms/tag/${PROJECT_ID}`;
    document.head.appendChild(script);
  }, []);

  return null;
};

export default Clarity;
