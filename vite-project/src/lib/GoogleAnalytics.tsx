import { useEffect } from "react";

const GA_ID = "G-VT160XERPB";

// Google's standard snippet. Calls queue in dataLayer until gtag.js arrives, so
// ReactGA.event(), which calls window.gtag, works from the first render.
const w = window as unknown as {
  dataLayer: unknown[];
  gtag: (...args: unknown[]) => void;
};
w.dataLayer = w.dataLayer || [];
w.gtag = function () {
  // gtag.js only reads real `arguments` objects, not arrays.
  // eslint-disable-next-line prefer-rest-params
  w.dataLayer.push(arguments);
};
w.gtag("js", new Date());
w.gtag("config", GA_ID);

let loaded = false;

/** Downloads gtag.js on mount. MainLayout mounts it after the page content. */
const GoogleAnalytics = () => {
  useEffect(() => {
    if (loaded) return;
    loaded = true;
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    document.head.appendChild(script);
  }, []);

  return null;
};

export default GoogleAnalytics;
