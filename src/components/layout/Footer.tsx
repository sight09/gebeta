import Link from "next/link";
import { GebetaLogo } from "@/components/brand/GebetaLogo";

const FOOTER_LINKS = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/zones", label: "Gaming Zones" },
  { href: "/tournaments", label: "Tournaments" },
  { href: "/communities", label: "Communities" },
  { href: "/games", label: "Developers" },
];

export function Footer() {
  return (
    <footer className="border-t border-gebeta-border/70 bg-gebeta-black/90 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 space-y-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <GebetaLogo variant="compact" />
            <span className="hidden md:inline-block text-xs text-gebeta-muted">
              • PLAY. CONNECT. GROW.
            </span>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-gray-300"
          >
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="hover:text-gebeta-gold-light transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex flex-col gap-3 border-t border-gebeta-border/50 pt-4 text-xs text-gebeta-muted sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>&copy; {new Date().getFullYear()} GEBETA (ገበታ)</span>
            <Link href="/terms" className="hover:text-gray-200 transition-colors">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-gray-200 transition-colors">
              Privacy
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="https://t.me/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gebeta-gold-light transition-colors"
            >
              Telegram
            </a>
            <a
              href="https://discord.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gebeta-gold-light transition-colors"
            >
              Discord
            </a>
            <a
              href="https://youtube.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gebeta-gold-light transition-colors"
            >
              YouTube
            </a>
            <a
              href="https://x.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gebeta-gold-light transition-colors"
            >
              X
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
