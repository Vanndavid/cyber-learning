import Link from "next/link";
import { SITE } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-ink-700/70">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-10 text-sm text-ink-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          <span className="font-medium text-ink-300">{SITE.name}</span> · {SITE.tagline}
        </p>
        <nav className="flex gap-5">
          <Link href="/series" className="hover:text-ink-100">Series</Link>
          <Link href="/labs" className="hover:text-ink-100">Labs</Link>
          <Link href="/paths" className="hover:text-ink-100">Paths</Link>
          <Link href="/dashboard" className="hover:text-ink-100">Dashboard</Link>
        </nav>
        <p className="text-xs">
          All labs run in a sandbox in your browser. Only attack systems you have permission to test.
        </p>
      </div>
    </footer>
  );
}
