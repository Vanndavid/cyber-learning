import Link from "next/link";
import { SITE } from "@/lib/site";
import { XpPill } from "./XpPill";
import { NavLinks } from "./NavLinks";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-ink-700/70 bg-ink-900/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <Logo />
          <span className="text-[17px]">{SITE.name}</span>
        </Link>
        <NavLinks />
        <div className="ml-auto flex items-center gap-3">
          <XpPill />
        </div>
      </div>
      <div className="border-t border-ink-700/70 px-2 py-1.5 sm:hidden">
        <NavLinks className="flex items-center justify-around gap-1" />
      </div>
    </header>
  );
}

function Logo() {
  return (
    <span className="relative grid size-8 place-items-center rounded-lg bg-gradient-to-br from-ai-strong via-aisec-strong to-cyber-strong shadow-lg shadow-ai-strong/20">
      <svg viewBox="0 0 24 24" className="size-[18px] text-white" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 3 4 6.5v5.2c0 4.6 3.3 8.3 8 9.3 4.7-1 8-4.7 8-9.3V6.5L12 3Z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    </span>
  );
}
