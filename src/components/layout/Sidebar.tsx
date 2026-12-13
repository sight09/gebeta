"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  Code2,
  Home,
  Info,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Trophy,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { GebetaLogo } from "@/components/brand/GebetaLogo";
import { cn } from "@/lib/utils";
import { ROLE_LABELS, getDashboardPathForRole } from "@/lib/auth/roles";
import type { Profile } from "@/types/database";

interface SidebarProps {
  profile: Profile | null;
  unreadNotifications?: number;
}

const NAV_LINKS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/zones", label: "Gaming Zones", icon: MapPin },
  { href: "/tournaments", label: "Tournaments", icon: Trophy },
  { href: "/communities", label: "Communities", icon: Users },
  { href: "/games", label: "Ethiopian Games", icon: Code2 },
  { href: "/search", label: "Search", icon: Search },
  { href: "/about", label: "About", icon: Info },
];

export function Sidebar({ profile, unreadNotifications = 0 }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const dashboardHref = profile
    ? getDashboardPathForRole(profile.role)
    : "/dashboard";
  const dashboardActive = isLinkActive(dashboardHref);

  useEffect(() => {
    if (!showSignOutConfirm) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !signingOut) {
        setShowSignOutConfirm(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showSignOutConfirm, signingOut]);

  async function confirmSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setShowSignOutConfirm(false);
      setMobileOpen(false);
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  function isLinkActive(href: string) {
    return href === "/" ? pathname === "/" : pathname.startsWith(href);
  }

  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-screen shrink-0 border-r border-gebeta-border/90 bg-gebeta-black/90 backdrop-blur-xl transition-all duration-200 z-30",
          collapsed ? "w-20" : "w-64"
        )}
        aria-label="Primary sidebar"
      >
        <div className="ethiopia-accent-bar h-0.5 w-full shrink-0" />

        {/* Brand & Collapse Toggle */}
        <div
          className={cn(
            "flex items-center border-b border-gebeta-border/80 px-4 py-4",
            collapsed ? "justify-center" : "justify-between"
          )}
        >
          <GebetaLogo variant={collapsed ? "icon" : "compact"} priority />
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="rounded-lg border border-transparent p-1.5 text-gebeta-muted hover:border-gebeta-border hover:bg-gebeta-surface hover:text-white transition-colors"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center border-b border-gebeta-border/60 py-2">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="rounded-lg p-1.5 text-gebeta-muted hover:bg-gebeta-surface hover:text-white transition-colors"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Navigation Links */}
        <nav
          className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
          aria-label="Main navigation"
        >
          {!collapsed && (
            <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-gebeta-muted">
              Explore
            </div>
          )}
          {NAV_LINKS.map((link) => {
            const Icon = link.icon;
            const active = isLinkActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                title={collapsed ? link.label : undefined}
                className={cn(
                  "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors",
                  collapsed && "justify-center px-2",
                  active
                    ? "bg-white/[0.06] text-white"
                    : "text-gray-400 hover:bg-white/[0.04] hover:text-gray-100"
                )}
              >
                {active && !collapsed && (
                  <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r bg-gebeta-gold" />
                )}
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0 transition-colors",
                    active
                      ? "text-gebeta-gold"
                      : "text-gebeta-muted group-hover:text-gebeta-gold-light"
                  )}
                />
                {!collapsed && <span className="truncate">{link.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Account / Auth Section */}
        <div className="space-y-1.5 border-t border-gebeta-border/70 p-3">
          {profile ? (
            <>
              {!collapsed && (
                <div className="mb-1 flex items-center gap-2.5 rounded-lg bg-white/[0.04] px-2.5 py-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gebeta-gold/15 text-xs font-bold text-gebeta-gold-light">
                    {profile.display_name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold text-gray-100">
                      {profile.display_name}
                    </div>
                    <div className="mt-0.5 truncate text-[10px] text-gebeta-muted">
                      {ROLE_LABELS[profile.role]}
                    </div>
                  </div>
                </div>
              )}

              <Link
                href="/notifications"
                title={collapsed ? "Notifications" : undefined}
                className={cn(
                  "relative flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-gray-400 transition-colors hover:bg-white/[0.04] hover:text-gray-100",
                  collapsed && "justify-center px-2"
                )}
              >
                <Bell className="h-4 w-4 shrink-0 text-gebeta-muted" />
                {!collapsed && <span>Notifications</span>}
                {unreadNotifications > 0 && (
                  <span
                    className={cn(
                      "flex h-4 min-w-4 items-center justify-center rounded-full bg-ethiopia-red px-1 text-[10px] font-bold text-white",
                      collapsed ? "absolute -right-1 -top-1" : "ml-auto"
                    )}
                  >
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </span>
                )}
              </Link>

              <Link
                href={dashboardHref}
                title={collapsed ? "Dashboard" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors",
                  collapsed && "justify-center px-2",
                  dashboardActive
                    ? "bg-gebeta-gold text-gebeta-black"
                    : "text-gray-300 hover:bg-white/[0.05] hover:text-white"
                )}
              >
                <LayoutDashboard
                  className={cn(
                    "h-4 w-4 shrink-0",
                    !dashboardActive && "text-gebeta-muted"
                  )}
                />
                {!collapsed && <span>Dashboard</span>}
              </Link>

              <button
                type="button"
                onClick={() => setShowSignOutConfirm(true)}
                title={collapsed ? "Sign Out" : undefined}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-gray-500 transition-colors hover:bg-ethiopia-red/10 hover:text-red-300",
                  collapsed && "justify-center px-2"
                )}
              >
                <LogOut className="h-4 w-4 shrink-0" />
                {!collapsed && <span>Sign Out</span>}
              </button>
            </>
          ) : (
            <div className="space-y-2">
              <Link
                href="/login"
                title={collapsed ? "Login" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl border border-gebeta-border px-3 py-2.5 text-xs font-semibold text-gray-200 hover:border-gebeta-gold/60 hover:bg-gebeta-surface hover:text-white transition-colors",
                  collapsed && "justify-center px-2"
                )}
              >
                <LogIn className="h-4 w-4 shrink-0 text-gebeta-gold" />
                {!collapsed && <span>Login</span>}
              </Link>
              <Link
                href="/register"
                title={collapsed ? "Join GEBETA" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl bg-gebeta-gold px-3 py-2.5 text-xs font-bold text-gebeta-black hover:bg-gebeta-gold-light transition-colors",
                  collapsed && "justify-center px-2"
                )}
              >
                <UserPlus className="h-4 w-4 shrink-0" />
                {!collapsed && <span>Join GEBETA</span>}
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Compact Header + Slide-Out Sidebar Drawer */}
      <header className="sticky top-0 z-40 border-b border-gebeta-border bg-gebeta-black/95 backdrop-blur-md lg:hidden">
        <div className="ethiopia-accent-bar h-0.5 w-full" />
        <div className="flex items-center justify-between px-4 py-3">
          <GebetaLogo variant="compact" priority />

          <div className="flex items-center gap-2">
            <Link
              href="/search"
              aria-label="Search"
              className="rounded-lg border border-gebeta-border bg-gebeta-charcoal p-2 text-gray-300"
            >
              <Search className="h-4 w-4" />
            </Link>
            {profile && (
              <Link
                href="/notifications"
                aria-label="Notifications"
                className="relative rounded-lg border border-gebeta-border bg-gebeta-charcoal p-2 text-gray-300"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-ethiopia-red px-1 text-[10px] font-bold text-white">
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </span>
                )}
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation sidebar"
              className="rounded-lg border border-gebeta-border bg-gebeta-charcoal p-2 text-gray-200"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Out Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative flex w-72 max-w-[85vw] flex-col border-r border-gebeta-border bg-gebeta-black shadow-2xl">
            <div className="ethiopia-accent-bar h-0.5 w-full" />
            <div className="flex items-center justify-between border-b border-gebeta-border px-4 py-3.5">
              <GebetaLogo variant="compact" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation sidebar"
                className="rounded-lg p-1.5 text-gebeta-muted hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_LINKS.map((link) => {
                const Icon = link.icon;
                const active = isLinkActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors",
                      active
                        ? "bg-white/[0.06] text-white"
                        : "text-gray-400 hover:bg-white/[0.04] hover:text-gray-100"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4",
                        active ? "text-gebeta-gold" : "text-gebeta-muted"
                      )}
                    />
                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-gebeta-border p-4 space-y-2.5">
              {profile ? (
                <>
                  <div className="rounded-xl border border-gebeta-border bg-gebeta-charcoal px-3 py-2">
                    <div className="text-xs font-semibold text-white">
                      {profile.display_name}
                    </div>
                    <div className="text-[11px] text-gebeta-gold">
                      {ROLE_LABELS[profile.role]}
                    </div>
                  </div>
                  <Link
                    href={dashboardHref}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-2 rounded-xl bg-gebeta-gold px-4 py-2.5 text-xs font-bold text-gebeta-black"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    <span>Dashboard</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      setShowSignOutConfirm(true);
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-ethiopia-red/40 bg-ethiopia-red/10 px-4 py-2.5 text-xs font-semibold text-red-300"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-xl border border-gebeta-border px-4 py-2.5 text-center text-xs font-semibold text-gray-200"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-xl bg-gebeta-gold px-4 py-2.5 text-center text-xs font-bold text-gebeta-black"
                  >
                    Join GEBETA
                  </Link>
                </>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Sign Out Confirmation Warning Modal */}
      {showSignOutConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="signout-warning-title"
          onClick={() => !signingOut && setShowSignOutConfirm(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-gebeta-gold/40 bg-gebeta-charcoal p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-ethiopia-yellow/40 bg-ethiopia-yellow/15 text-ethiopia-yellow">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1.5">
                <h2
                  id="signout-warning-title"
                  className="font-display text-lg font-bold text-white"
                >
                  Sign out of GEBETA?
                </h2>
                <p className="text-xs leading-relaxed text-gebeta-muted">
                  You are currently signed in as{" "}
                  <span className="font-semibold text-white">
                    {profile?.display_name ?? "this account"}
                  </span>
                  . If you sign out, you will need to log in again to access your
                  dashboard, booking requests, and notifications.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={signingOut}
                onClick={() => setShowSignOutConfirm(false)}
                className="rounded-xl border border-gebeta-border bg-gebeta-black px-4 py-2 text-xs font-semibold text-gray-200 hover:border-gebeta-gold/50 hover:text-white transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={signingOut}
                onClick={confirmSignOut}
                className="inline-flex items-center gap-1.5 rounded-xl bg-ethiopia-red px-4 py-2 text-xs font-semibold text-white hover:bg-red-600 transition-colors disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{signingOut ? "Signing out..." : "Yes, Sign Out"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
