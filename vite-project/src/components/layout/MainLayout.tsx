import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { Suspense, useState, useEffect, useRef } from "react";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebaseApp";
import { useAuth } from "@/features/auth/AuthContext";
import { Button } from "@/components/ui/button";
import { ChevronDown } from "lucide-react";
import NavDropdown, { type NavItem } from "./NavDropdown";
import marathonData from "@/data/marathon-data.json";
import Footer from "./Footer";

type NavBehavior = "static" | "sticky" | "fixed" | "auto-hide";

const TOOL_LINKS: NavItem[] = [
  { href: "/calculator", label: "Pace Calculator" },
  { href: "/vdot", label: "VDOT Calculator" },
  { href: "/plan", label: "Training Plans" },
  { href: "/simulate", label: "Race Simulator" },
  { href: "/fuel", label: "Fuel Planner" },
  { href: "/elevation-finder", label: "Elevation Finder" },
];

// Most visited first: unique visitors to /preview-route/* plus the matching
// /race/* page, PostHog, Dec 2025 to Dec 2026. Unlisted routes go last.
const ROUTES_BY_VISITORS = [
  "boston", "nyc", "london", "oslo", "paris", "chicago", "marine-corps",
  "berlin", "tokyo", "valencia", "sydney", "big-sur", "amsterdam",
];

const ROUTE_LINKS: NavItem[] = [
  ...new Set([...ROUTES_BY_VISITORS, ...Object.keys(marathonData)]),
].map((slug) => ({
  href: `/preview-route/${slug}`,
  label: marathonData[slug as keyof typeof marathonData].name,
}));

export default function MainLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [navVisible, setNavVisible] = useState(true);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);

  // Navigation behavior configuration
  const navBehavior: NavBehavior = "auto-hide" as NavBehavior;

  // Handle scroll behavior for sticky/auto-hide nav
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Track if we've scrolled (for styling)
      setScrolled(currentScrollY > 10);

      // Auto-hide behavior
      if (navBehavior === "auto-hide") {
        if (currentScrollY < lastScrollY || currentScrollY < 100) {
          setNavVisible(true);
        } else {
          setNavVisible(false);
          setMobileMenuOpen(false); // Close mobile menu when hiding
        }
      }

      setLastScrollY(currentScrollY);
    };

    if (navBehavior === "sticky" || navBehavior === "auto-hide") {
      window.addEventListener("scroll", handleScroll, { passive: true });
      return () => window.removeEventListener("scroll", handleScroll);
    }
  }, [lastScrollY, navBehavior]);

  // Close mobile menu when route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Reset mobile preview state when menu closes
  useEffect(() => {
    if (!mobileMenuOpen) {
      setMobilePreviewOpen(false);
    }
  }, [mobileMenuOpen]);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  // Keyboard: focus moves into the drawer on open, Escape closes it, and
  // focus returns to the menu button on close.
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const wasMenuOpen = useRef(false);
  useEffect(() => {
    if (mobileMenuOpen) {
      closeButtonRef.current?.focus();
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") return setMobileMenuOpen(false);
        if (e.key !== "Tab") return;
        // Keep Tab inside the open drawer instead of leaking to the page behind.
        const items = document.getElementById("mobile-nav")?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
        if (!items?.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      };
      document.addEventListener("keydown", onKey);
      wasMenuOpen.current = true;
      return () => document.removeEventListener("keydown", onKey);
    }
    if (wasMenuOpen.current) menuButtonRef.current?.focus();
    wasMenuOpen.current = false;
  }, [mobileMenuOpen]);

  const accountLinks: NavItem[] = user
    ? [
        { href: "/dashboard", label: "Dashboard" },
        { href: "/settings", label: "Settings" },
      ]
    : [{ href: "/login", label: "Login" }];

  const isActive = (href: string) =>
    location.pathname === href || location.pathname.startsWith(`${href}/`);

  const drawerLink = ({ href, label }: NavItem) => (
    <Link
      key={href}
      to={href}
      aria-current={isActive(href) ? "page" : undefined}
      className={`block py-3 px-4 text-lg font-medium rounded-lg transition-colors ${
        isActive(href)
          ? "bg-emerald-50 text-emerald-600"
          : "text-gray-900 hover:bg-gray-100 hover:text-emerald-600"
      }`}
      onClick={() => setMobileMenuOpen(false)}
    >
      {label}
    </Link>
  );

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/");
      setMobileMenuOpen(false);
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  // Dynamic header classes based on behavior
  const getHeaderClasses = () => {
    const baseClasses =
      "flex justify-between items-center px-4 py-4 border-b border-gray-200 transition-all duration-300";

    switch (navBehavior) {
      case "static":
        return `${baseClasses} bg-white relative z-50`;

      case "sticky":
        return `${baseClasses} sticky top-0 z-50 ${
          scrolled ? "bg-white/90 backdrop-blur-md shadow-md" : "bg-white"
        }`;

      case "fixed":
        return `${baseClasses} fixed top-0 left-0 right-0 z-50 ${
          scrolled ? "bg-white/90 backdrop-blur-md shadow-md" : "bg-white"
        }`;

      case "auto-hide":
        return `${baseClasses} fixed top-0 left-0 right-0 z-50 transform transition-transform duration-300 ${
          navVisible ? "translate-y-0" : "-translate-y-full"
        } ${scrolled ? "bg-white/90 backdrop-blur-md shadow-md" : "bg-white"}`;

      default:
        return `${baseClasses} bg-white relative z-50`;
    }
  };

  // Add padding to body when using fixed/auto-hide nav
  const getMainClasses = () => {
    if (navBehavior === "fixed" || navBehavior === "auto-hide") {
      return "pt-[72px]"; // Adjust based on your header height
    }
    return "";
  };

  return (
    <div className="bg-white text-gray-900 min-h-screen flex flex-col">
      <header className={getHeaderClasses()}>
        <Link
          to="/"
          className="text-xl font-bold text-gray-900 z-30 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
          aria-label="Go to homepage"
        >
          TrainPace
        </Link>

        {/* Desktop Navigation */}
        <nav data-testid="desktop-nav" className="hidden lg:flex items-center gap-x-6 whitespace-nowrap">
          <NavDropdown label="Tools" items={TOOL_LINKS} isActive={isActive} />
          <NavDropdown label="Preview Routes" items={ROUTE_LINKS} isActive={isActive} />
          {accountLinks.map(({ href, label }) => (
            <Link
              key={href}
              to={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={`transition-colors ${
                isActive(href)
                  ? "text-emerald-600"
                  : "text-gray-700 hover:text-emerald-600"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>

        {/* Mobile Menu Button */}
        <Button
          variant="outline"
          size="sm"
          ref={menuButtonRef}
          onClick={() => setMobileMenuOpen(true)}
          className="lg:hidden p-2"
          aria-label="Open menu"
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-nav"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        </Button>
      </header>

      {/* Mobile Navigation Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Navigation Drawer */}
      {/* `invisible` when closed takes the off-screen links out of the tab
          order and the accessibility tree. Visibility transitions only on
          close (so it flips after the slide-out); on open it is immediate so
          focus can move into the drawer. */}
      <div
        id="mobile-nav"
        role="dialog"
        aria-modal={mobileMenuOpen}
        aria-label="Site menu"
        className={`fixed top-0 right-0 h-full bg-white shadow-xl z-50 duration-300 ease-in-out w-80 max-w-full lg:hidden flex flex-col ${
          mobileMenuOpen
            ? "translate-x-0 visible transition-transform"
            : "translate-x-full invisible transition-[transform,visibility]"
        }`}
      >
        <div className="p-6 flex-shrink-0">
          <div className="flex items-center justify-end">
            <Button
              variant="outline"
              size="sm"
              ref={closeButtonRef}
              onClick={() => setMobileMenuOpen(false)}
              className="p-2"
              aria-label="Close menu"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </Button>
          </div>

        </div>

        {/* Scrollable nav content */}
        <div className="flex-1 overflow-y-auto px-6 pb-6">
          <nav className="space-y-1 text-left">
            {location.pathname !== "/" && drawerLink({ href: "/", label: "Home" })}
            {TOOL_LINKS.map(drawerLink)}
            <button
              type="button"
              onClick={() => setMobilePreviewOpen(!mobilePreviewOpen)}
              aria-expanded={mobilePreviewOpen}
              className="flex w-full items-center justify-between rounded-lg px-4 py-3 text-lg font-medium text-gray-900 transition-colors hover:bg-gray-100 hover:text-emerald-600"
            >
              Preview Routes
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  mobilePreviewOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {mobilePreviewOpen && (
              <div className="pl-4">{ROUTE_LINKS.map(drawerLink)}</div>
            )}
            {accountLinks.map(drawerLink)}
            {user && (
              <Button
                variant="outline"
                className="w-full mt-6"
                onClick={handleLogout}
                disabled={loading}
              >
                Logout
              </Button>
            )}
          </nav>
        </div>
      </div>

      <main className={`${getMainClasses()} flex-grow`}>
        <Suspense
          fallback={
            <div className="flex items-center justify-center py-32">
              <div
                className="h-8 w-8 animate-spin rounded-full border-2 border-gray-200 border-t-emerald-600"
                role="status"
                aria-label="Loading"
              />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
