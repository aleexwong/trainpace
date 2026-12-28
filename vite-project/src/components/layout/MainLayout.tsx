import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { Suspense, useState, useEffect, useRef } from "react";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebaseApp";
import { useAuth } from "@/features/auth/AuthContext";
import { Button } from "@/components/ui/button";
import { ChevronDown } from "lucide-react";
import type { NavItem } from "./NavDropdown";
import SiteHeader from "./SiteHeader";
import { ROUTE_LINKS, TOOL_LINKS } from "./navLinks";
import Footer from "./Footer";
import GoogleAnalytics from "@/lib/GoogleAnalytics";

export default function MainLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [navVisible, setNavVisible] = useState(true);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);

  // Hide the header on scroll down, show it on scroll up
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Track if we've scrolled (for styling)
      setScrolled(currentScrollY > 10);

      if (currentScrollY < lastScrollY || currentScrollY < 100) {
        setNavVisible(true);
      } else {
        setNavVisible(false);
        setMobileMenuOpen(false); // Close mobile menu when hiding
      }

      setLastScrollY(currentScrollY);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [lastScrollY]);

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

  return (
    <div className="bg-white text-gray-900 min-h-screen flex flex-col">
      <SiteHeader
        accountLinks={accountLinks}
        isActive={isActive}
        visible={navVisible}
        scrolled={scrolled}
        menuOpen={mobileMenuOpen}
        onOpenMenu={() => setMobileMenuOpen(true)}
        menuButtonRef={menuButtonRef}
      />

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

      {/* min-h-screen keeps the footer below the fold while a lazy page loads.
          Without it the footer paints under the spinner, then jumps (CLS 0.5). */}
      <main className="pt-16 flex-grow min-h-screen">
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
          {/* Inside Suspense so it starts only once the page itself has rendered. */}
          <GoogleAnalytics />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
