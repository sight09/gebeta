import Link from "next/link";
import { GebetaLogo } from "@/components/brand/GebetaLogo";
import { ROLE_LABELS } from "@/lib/auth/roles";
import type { Profile } from "@/types/database";

interface DashboardShellProps {
  profile: Profile;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function DashboardShell({
  profile,
  title,
  subtitle,
  children,
}: DashboardShellProps) {
  const navItems = [
    { href: "/dashboard/gamer", label: "Gamer Hub", show: true },
    {
      href: "/dashboard/owner",
      label: "Zone Owner",
      show: profile.role === "zone_owner" || profile.role === "admin",
    },
    {
      href: "/dashboard/organization",
      label: "Organization",
      show: profile.role === "org_rep" || profile.role === "admin",
    },
    {
      href: "/dashboard/organizer",
      label: "Tournaments",
      show:
        profile.role === "tournament_organizer" ||
        profile.role === "org_rep" ||
        profile.role === "admin",
    },
    {
      href: "/dashboard/admin",
      label: "Admin Moderation",
      show: profile.role === "admin",
    },
  ].filter((i) => i.show);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="rounded-2xl border border-gebeta-border bg-gebeta-charcoal p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <GebetaLogo variant="icon" href="/dashboard" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl font-bold text-white sm:text-2xl">
                  {title}
                </h1>
                <span className="rounded-full border border-gebeta-gold/40 bg-gebeta-gold/10 px-2.5 py-0.5 text-[11px] font-semibold text-gebeta-gold-light">
                  {ROLE_LABELS[profile.role]}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-gebeta-muted">{subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/gamers/${profile.username}`}
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-1.5 text-xs text-gray-200 hover:border-gebeta-gold"
            >
              Public Profile (@{profile.username})
            </Link>
            <Link
              href="/notifications"
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-1.5 text-xs text-gray-200 hover:border-gebeta-gold"
            >
              Notifications
            </Link>
          </div>
        </div>

        <nav className="mt-5 flex flex-wrap gap-2 border-t border-gebeta-border pt-4">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3.5 py-1.5 text-xs font-medium text-gray-200 hover:border-gebeta-gold hover:text-gebeta-gold-light transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      {children}
    </div>
  );
}
