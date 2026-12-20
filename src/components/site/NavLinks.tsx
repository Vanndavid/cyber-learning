"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/series", label: "Series" },
  { href: "/labs", label: "Labs" },
  { href: "/paths", label: "Paths" },
  { href: "/dashboard", label: "Dashboard" },
];

export function NavLinks({ className = "hidden items-center gap-1 sm:flex" }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav className={className}>
      {LINKS.map((l) => {
        const active = pathname === l.href || pathname.startsWith(l.href + "/");
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
              active ? "bg-ink-800 text-ink-100" : "text-ink-300 hover:text-ink-100"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
