import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { readDemoStore } from "@/lib/demo/store";
import { getCurrentUserContext } from "@/lib/auth/rbac";
import { getDashboardPathForRole } from "@/lib/auth/roles";
import {
  HeroQuickSearch,
  InteractiveDiscoveryHub,
  InteractiveRoleBar,
} from "@/components/home/DynamicLandingSections";
import { PromoSlider } from "@/components/home/PromoSlider";
import type {
  Community,
  EthiopianGame,
  GamingZone,
  Tournament,
} from "@/types/database";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const demoMode = isDemoModeEnabled();
  const configured = isSupabaseConfigured();
  const authCtx = await getCurrentUserContext();

  let zones: GamingZone[] = [];
  let tournaments: Tournament[] = [];
  let communities: Community[] = [];
  let games: Array<EthiopianGame & { game_developers?: { name: string } | null }> = [];

  if (demoMode) {
    const store = readDemoStore();
    zones = store.zones
      .filter((z) => z.verification_status === "verified" && z.is_active)
      .slice(0, 6);
    tournaments = store.tournaments
      .filter((t) => ["published", "registration_open", "ongoing"].includes(t.status))
      .slice(0, 6);
    communities = store.communities
      .filter((c) => c.moderation_status === "active" && c.is_public)
      .slice(0, 6);
    games = store.games
      .filter((g) => g.approval_status === "verified")
      .slice(0, 6)
      .map((g) => ({
        ...g,
        game_developers: store.developers.find((d) => d.id === g.developer_id) ?? null,
      }));
  } else if (configured) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const [zonesRes, tournRes, commRes, gamesRes] = await Promise.all([
        supabase
          .from("gaming_zones")
          .select("*")
          .eq("verification_status", "verified")
          .eq("is_active", true)
          .order("created_at", { ascending: false })
          .limit(6),
        supabase
          .from("tournaments")
          .select("*")
          .in("status", ["published", "registration_open", "ongoing"])
          .order("start_date", { ascending: true })
          .limit(6),
        supabase
          .from("communities")
          .select("*")
          .eq("moderation_status", "active")
          .eq("is_public", true)
          .order("created_at", { ascending: false })
          .limit(6),
        supabase
          .from("games")
          .select("*, game_developers(name)")
          .eq("approval_status", "verified")
          .order("created_at", { ascending: false })
          .limit(6),
      ]);

      zones = (zonesRes.data as GamingZone[]) ?? [];
      tournaments = (tournRes.data as Tournament[]) ?? [];
      communities = (commRes.data as Community[]) ?? [];
      games =
        (gamesRes.data as Array<
          EthiopianGame & { game_developers?: { name: string } | null }
        >) ?? [];
    }
  }

  const secondaryCtaHref = authCtx
    ? getDashboardPathForRole(authCtx.profile.role)
    : "/register";
  const secondaryCtaLabel = authCtx ? "Open Dashboard" : "Join GEBETA";

  return (
    <div>
      {/* 1. Open, Atmospheric Hero */}
      <section className="relative overflow-hidden border-b border-gebeta-border/60">
        <div aria-hidden="true" className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/gebeta-hero-bg.jpg"
            alt=""
            className="h-full w-full object-cover object-center opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-gebeta-black/90 via-gebeta-black/60 to-gebeta-black/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-gebeta-black via-transparent to-gebeta-black/40" />
        </div>

        <div className="relative mx-auto flex min-h-[76vh] max-w-7xl flex-col justify-center px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-gebeta-gold-light">
              <span className="h-2 w-2 rounded-full bg-ethiopia-green animate-pulse" />
              <span>GEBETA • ገበታ • PLAY. CONNECT. GROW.</span>
            </div>

            <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-6xl leading-[1.08] drop-shadow-lg">
              Ethiopia&apos;s Gaming Community Starts Here.
            </h1>

            <p className="text-base sm:text-lg text-gray-200 leading-relaxed max-w-xl">
              Discover verified gaming zones, compete in esports, join local
              communities, and explore Ethiopian-made games.
            </p>

            <HeroQuickSearch />

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/zones"
                className="inline-flex items-center gap-2 rounded-xl bg-gebeta-gold px-6 py-3.5 text-sm font-bold text-gebeta-black hover:bg-gebeta-gold-light transition-all shadow-lg"
              >
                <Compass className="h-4 w-4" />
                <span>Explore Gaming Zones</span>
              </Link>
              <Link
                href={secondaryCtaHref}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-gebeta-black/60 px-6 py-3.5 text-sm font-semibold text-white hover:border-gebeta-gold hover:text-gebeta-gold-light backdrop-blur-md transition-all"
              >
                <span>{secondaryCtaLabel}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Interactive Live Discovery Hub */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Live Across Ethiopia
            </h2>
            <p className="mt-1 text-sm text-gebeta-muted">
              Switch tabs or filter by city to explore active parts of the ecosystem.
            </p>
          </div>
        </div>

        <InteractiveDiscoveryHub
          zones={zones}
          tournaments={tournaments}
          communities={communities}
          games={games}
        />
      </section>

      {/* 3. Compact Auto-Sliding Advertisement Box */}
      <section className="border-t border-gebeta-border/60 bg-gebeta-charcoal/25 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <PromoSlider />
        </div>
      </section>

      {/* 4. Minimal Interactive Join Bar */}
      <section className="border-t border-gebeta-border/60">
        <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8">
          <InteractiveRoleBar />
        </div>
      </section>
    </div>
  );
}
