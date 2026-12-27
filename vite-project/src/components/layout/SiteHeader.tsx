import type { Ref } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import NavDropdown, { type NavItem } from "./NavDropdown";
import { ROUTE_LINKS, TOOL_LINKS } from "./navLinks";

interface SiteHeaderProps {
  accountLinks: NavItem[];
  isActive: (href: string) => boolean;
  visible?: boolean;
  scrolled?: boolean;
  menuOpen?: boolean;
  onOpenMenu?: () => void;
  menuButtonRef?: Ref<HTMLButtonElement>;
}

/** Also rendered to static HTML by prerender.jsx: no browser APIs or Firebase here. */
export default function SiteHeader({
  accountLinks,
  isActive,
  visible = true,
  scrolled = false,
  menuOpen = false,
  onOpenMenu,
  menuButtonRef,
}: SiteHeaderProps) {
  return (
    <header
      className={`flex justify-between items-center h-16 px-4 border-b border-gray-200 fixed top-0 left-0 right-0 z-50 transform transition-transform duration-300 ${
        visible ? "translate-y-0" : "-translate-y-full"
      } ${scrolled ? "bg-white/90 backdrop-blur-md shadow-md" : "bg-white"}`}
    >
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
        onClick={onOpenMenu}
        className="lg:hidden p-2"
        aria-label="Open menu"
        aria-expanded={menuOpen}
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
  );
}
