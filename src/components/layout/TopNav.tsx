"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, X } from "lucide-react";
import { GebetaLogo } from "@/components/brand/GebetaLogo";
import { cn } from "@/lib/utils";

const PUBLIC_LINKS = [
  { href: "/", label: "Home" },
  { href: "/zones", label: "Gaming Zones" },
  { href: "/tournaments", label: "Tournaments" },
  { href: "/communities", label: "Communities" },
  { href: "/games", label: "Ethiopian Games" },
  { href: "/about", label: "About" },
];

export function TopNav() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-gebeta-border/80 bg-gebeta-black/80 backdrop-blur-xl">
      <div className="ethiopia-accent-bar h-0.5 w-full" />
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-7">
          <div className="hidden sm:block">
            <GebetaLogo variant="full" priority />
          </div>
          <div className="sm:hidden">
            <GebetaLogo variant="compact" priority />
          </div>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Landing navigation">
            {PUBLIC_LINKS.map((link) => {
              const active =
                link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "rounded-xl px-3.5 py-2 text-sm font-medium transition-all",
                    active
                      ? "bg-gebeta-gold/15 text-gebeta-gold-light border border-gebeta-gold/30"
                      : "text-gray-300 border border-transparent hover:bg-gebeta-surface/80 hover:text-white"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:flex items-center gap-2.5">
          <Link
            href="/search"
            className="inline-flex items-center gap-1.5 rounded-xl border border-gebeta-border bg-gebeta-charcoal/80 px-3.5 py-2 text-xs font-medium text-gray-200 hover:border-gebeta-gold/60 hover:text-white transition-colors"
          >
            <Search className="h-3.5 w-3.5 text-gebeta-gold" />
            <span>Search</span>
          </Link>
          <Link
            href="/login"
            className="rounded-xl border border-gebeta-border px-4 py-2 text-xs font-semibold text-gray-100 hover:border-gebeta-gold/60 hover:bg-gebeta-surface transition-colors"
          >
            Login
          </Link>
          <Link
            href="/register"
            className="rounded-xl bg-gebeta-gold px-4 py-2 text-xs font-bold text-gebeta-black hover:bg-gebeta-gold-light transition-colors shadow"
          >
            Join GEBETA
          </Link>
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <Link
            href="/search"
            aria-label="Search"
            className="rounded-lg border border-gebeta-border bg-gebeta-charcoal p-2 text-gray-200"
          >
            <Search className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="rounded-lg border border-gebeta-border bg-gebeta-charcoal p-2 text-gray-200"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-gebeta-border bg-gebeta-charcoal/95 px-4 py-4 backdrop-blur-xl lg:hidden">
          <nav className="flex flex-col space-y-1">
            {PUBLIC_LINKS.map((link) => {
              const active =
                link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-xl px-3 py-2.5 text-sm font-medium",
                    active
                      ? "bg-gebeta-gold/15 text-gebeta-gold-light"
                      : "text-gray-200 hover:bg-gebeta-surface"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
            <div className="pt-3 mt-2 border-t border-gebeta-border grid grid-cols-2 gap-2">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-gebeta-border px-4 py-2.5 text-center text-xs font-semibold text-gray-100"
              >
                Login
              </Link>
              <Link
                href="/register"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-gebeta-gold px-4 py-2.5 text-center text-xs font-bold text-gebeta-black"
              >
                Join GEBETA
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
