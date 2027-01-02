import type { NavItem } from "./NavDropdown";

export const TOOL_LINKS: NavItem[] = [
  { href: "/calculator", label: "Pace Calculator" },
  { href: "/vdot", label: "VDOT Calculator" },
  { href: "/plan", label: "Training Plans" },
  { href: "/simulate", label: "Race Simulator" },
  { href: "/pace-band", label: "Pace Band" },
  { href: "/fuel", label: "Fuel Planner" },
  { href: "/elevation-finder", label: "Elevation Finder" },
];

// Names are copied from marathon-data.json: the nav is on every page, and
// importing that file would add 29 KB (gzip) to the entry bundle.
// navLinks.test.ts fails if the two differ.
//
// Most visited first: unique visitors to /preview-route/* plus the matching
// /race/* page, PostHog, Dec 2025 to Dec 2026. Routes without data go last.
const ROUTES = [
  ["boston", "Boston Marathon"],
  ["nyc", "New York City Marathon"],
  ["london", "London Marathon"],
  ["oslo", "Oslo Marathon"],
  ["paris", "Paris Marathon"],
  ["chicago", "Chicago Marathon"],
  ["marine-corps", "Marine Corps Marathon"],
  ["berlin", "Berlin Marathon"],
  ["tokyo", "Tokyo Marathon"],
  ["valencia", "Valencia Marathon"],
  ["sydney", "Sydney Marathon"],
  ["big-sur", "Big Sur Marathon"],
  ["amsterdam", "Amsterdam Marathon"],
  ["rotterdam", "Rotterdam Marathon"],
  ["california-international", "California International Marathon"],
];

export const ROUTE_LINKS: NavItem[] = ROUTES.map(([slug, label]) => ({
  href: `/preview-route/${slug}`,
  label,
}));
