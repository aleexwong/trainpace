import { cn } from "@/lib/utils";

/** Heading + plain list of internal links (hub lists, per-page "Related"). */
export function SeoLinkList({
  title,
  links,
  className,
}: {
  title: string;
  links: { href: string; label: string }[];
  className?: string;
}) {
  if (!links.length) return null;
  return (
    <nav aria-label={title} className={cn("text-left", className)}>
      <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {links.map((link) => (
          <li key={link.href}>
            <a href={link.href} className="text-emerald-800 underline hover:text-emerald-950">
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
