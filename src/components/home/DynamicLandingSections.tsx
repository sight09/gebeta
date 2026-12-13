"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  Code2,
  MapPin,
  Search,
  Trophy,
  Users,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn, formatDate } from "@/lib/utils";
import type {
  Community,
  EthiopianGame,
  GamingZone,
  Tournament,
} from "@/types/database";

export function HeroQuickSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/zones");
  }

  return (
    <form
      onSubmit={handleSearch}
      className="flex w-full max-w-xl items-center gap-2 rounded-2xl border border-gebeta-gold/30 bg-gebeta-black/75 p-1.5 backdrop-blur-md shadow-xl transition-colors focus-within:border-gebeta-gold/70"
    >
      <Search className="ml-3 h-4 w-4 shrink-0 text-gebeta-gold" />
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search zones, Tekken 8, EA FC 25, or Addis Ababa..."
        className="w-full bg-transparent px-2 py-2 text-sm text-white placeholder-gray-400 focus:outline-none"
      />
      <button
        type="submit"
        className="shrink-0 rounded-xl bg-gebeta-gold px-4 py-2 text-xs font-bold text-gebeta-black hover:bg-gebeta-gold-light transition-colors"
      >
        Search
      </button>
    </form>
  );
}

type HubTab = "zones" | "tournaments" | "communities" | "games";

const HUB_TABS: Array<{ key: HubTab; label: string; href: string; icon: typeof MapPin }> = [
  { key: "zones", label: "Gaming Zones", href: "/zones", icon: MapPin },
  { key: "tournaments", label: "Tournaments", href: "/tournaments", icon: Trophy },
  { key: "communities", label: "Communities", href: "/communities", icon: Users },
  { key: "games", label: "Ethiopian Games", href: "/games", icon: Code2 },
];

export function InteractiveDiscoveryHub({
  zones,
  tournaments,
  communities,
  games,
}: {
  zones: GamingZone[];
  tournaments: Tournament[];
  communities: Community[];
  games: Array<EthiopianGame & { game_developers?: { name: string } | null }>;
}) {
  const [tab, setTab] = useState<HubTab>("zones");
  const [cityFilter, setCityFilter] = useState<string>("All");

  const cities = useMemo(() => {
    const set = new Set<string>(["All"]);
    zones.forEach((z) => z.city && set.add(z.city));
    tournaments.forEach((t) => t.city && set.add(t.city));
    communities.forEach((c) => c.city && set.add(c.city));
    return Array.from(set).slice(0, 5);
  }, [zones, tournaments, communities]);

  const activeMeta = HUB_TABS.find((t) => t.key === tab) ?? HUB_TABS[0];

  const filteredZones =
    cityFilter === "All"
      ? zones
      : zones.filter((z) => z.city.toLowerCase() === cityFilter.toLowerCase());

  const filteredTournaments =
    cityFilter === "All"
      ? tournaments
      : tournaments.filter(
          (t) => !t.city || t.city.toLowerCase() === cityFilter.toLowerCase()
        );

  const filteredCommunities =
    cityFilter === "All"
      ? communities
      : communities.filter(
          (c) => !c.city || c.city.toLowerCase() === cityFilter.toLowerCase()
        );

  return (
    <div className="space-y-8">
      {/* Clean Interactive Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gebeta-border/70 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          {HUB_TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all",
                  active
                    ? "bg-gebeta-gold text-gebeta-black shadow"
                    : "text-gray-300 hover:bg-gebeta-surface hover:text-white"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab !== "games" && cities.length > 1 && (
            <div className="flex items-center gap-1 rounded-full bg-gebeta-charcoal/80 p-1">
              {cities.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCityFilter(c)}
                  className={cn(
                    "rounded-full px-3 py-1 text-[11px] font-medium transition-colors",
                    cityFilter === c
                      ? "bg-gebeta-black text-gebeta-gold-light"
                      : "text-gebeta-muted hover:text-white"
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          )}

          <Link
            href={activeMeta.href}
            className="inline-flex items-center gap-1 text-xs font-semibold text-gebeta-gold hover:text-gebeta-gold-light ml-2"
          >
            <span>See all</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Dynamic Content Area */}
      <div key={`${tab}-${cityFilter}`} className="animate-fade-slide">
        {tab === "zones" && (
          <CardGrid
            emptyLabel="No verified gaming zones listed for this filter yet."
            emptyHref="/register?role=zone_owner"
            emptyCta="List a Gaming Zone"
          >
            {filteredZones.map((zone) => (
              <Link
                key={zone.id}
                href={`/zones/${zone.slug}`}
                className="group rounded-2xl bg-gebeta-charcoal/70 p-6 backdrop-blur-sm ring-1 ring-white/5 hover:ring-gebeta-gold/50 hover:-translate-y-1 transition-all flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-gebeta-gold">
                      {zone.city}
                      {zone.subcity_area ? ` • ${zone.subcity_area}` : ""}
                    </span>
                    <StatusBadge status={zone.verification_status} />
                  </div>
                  <h3 className="font-display text-lg font-bold text-white group-hover:text-gebeta-gold-light transition-colors">
                    {zone.name}
                  </h3>
                  <p className="line-clamp-2 text-xs text-gebeta-muted leading-relaxed">
                    {zone.description}
                  </p>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-300 pt-2">
                  <span className="truncate">{zone.address}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-gebeta-gold shrink-0 ml-3">
                    Book <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </Link>
            ))}
          </CardGrid>
        )}

        {tab === "tournaments" && (
          <CardGrid
            emptyLabel="No upcoming tournaments published yet."
            emptyHref="/tournaments"
            emptyCta="Explore Tournaments"
          >
            {filteredTournaments.map((t) => (
              <Link
                key={t.id}
                href={`/tournaments/${t.slug}`}
                className="group rounded-2xl bg-gebeta-charcoal/70 p-6 backdrop-blur-sm ring-1 ring-white/5 hover:ring-gebeta-gold/50 hover:-translate-y-1 transition-all flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-gebeta-gold">
                      {t.game_title}
                    </span>
                    <StatusBadge status={t.status} />
                  </div>
                  <h3 className="font-display text-lg font-bold text-white group-hover:text-gebeta-gold-light transition-colors">
                    {t.title}
                  </h3>
                  <p className="line-clamp-2 text-xs text-gebeta-muted leading-relaxed">
                    {t.description}
                  </p>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-300 pt-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-gebeta-gold" />
                    {formatDate(t.start_date)}
                  </span>
                  <span className="capitalize text-gebeta-gold font-semibold">
                    {t.format} &rarr;
                  </span>
                </div>
              </Link>
            ))}
          </CardGrid>
        )}

        {tab === "communities" && (
          <CardGrid
            emptyLabel="No active communities found for this city yet."
            emptyHref="/communities"
            emptyCta="Explore Communities"
          >
            {filteredCommunities.map((c) => (
              <Link
                key={c.id}
                href={`/communities/${c.slug}`}
                className="group rounded-2xl bg-gebeta-charcoal/70 p-6 backdrop-blur-sm ring-1 ring-white/5 hover:ring-gebeta-gold/50 hover:-translate-y-1 transition-all flex flex-col justify-between gap-5"
              >
                <div className="space-y-2.5">
                  <span className="text-xs font-semibold text-gebeta-gold">
                    {c.focus_game ?? "Multi-Game"} • {c.city ?? "Ethiopia"}
                  </span>
                  <h3 className="font-display text-lg font-bold text-white group-hover:text-gebeta-gold-light transition-colors">
                    {c.name}
                  </h3>
                  <p className="line-clamp-2 text-xs text-gebeta-muted leading-relaxed">
                    {c.description}
                  </p>
                </div>
                <span className="text-xs font-semibold text-gebeta-gold">
                  Join community &rarr;
                </span>
              </Link>
            ))}
          </CardGrid>
        )}

        {tab === "games" && (
          <CardGrid
            emptyLabel="No Ethiopian games published yet."
            emptyHref="/games"
            emptyCta="Submit a Game"
          >
            {games.map((g) => (
              <Link
                key={g.id}
                href={`/games/${g.slug}`}
                className="group rounded-2xl bg-gebeta-charcoal/70 p-6 backdrop-blur-sm ring-1 ring-white/5 hover:ring-gebeta-gold/50 hover:-translate-y-1 transition-all flex flex-col justify-between gap-5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-gebeta-gold">{g.category}</span>
                    <span className="capitalize text-gebeta-muted">
                      {g.release_status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-white group-hover:text-gebeta-gold-light transition-colors">
                    {g.title}
                  </h3>
                  <p className="line-clamp-2 text-xs text-gebeta-muted leading-relaxed">
                    {g.tagline ?? g.description}
                  </p>
                </div>
                <span className="text-xs text-gray-300">
                  By {g.game_developers?.name ?? "Ethiopian Developer"}
                </span>
              </Link>
            ))}
          </CardGrid>
        )}
      </div>
    </div>
  );
}

function CardGrid({
  children,
  emptyLabel,
  emptyHref,
  emptyCta,
}: {
  children: React.ReactNode[];
  emptyLabel: string;
  emptyHref: string;
  emptyCta: string;
}) {
  if (!children || children.length === 0) {
    return (
      <div className="py-12 text-center space-y-3">
        <p className="text-sm text-gebeta-muted">{emptyLabel}</p>
        <Link
          href={emptyHref}
          className="inline-flex items-center gap-1.5 rounded-xl border border-gebeta-gold/50 px-4 py-2 text-xs font-semibold text-gebeta-gold-light hover:bg-gebeta-surface transition-colors"
        >
          <span>{emptyCta}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    );
  }

  return <div className="grid gap-6 md:grid-cols-3">{children}</div>;
}

const ROLES = [
  { key: "gamer", label: "Gamer", summary: "Discover zones, request bookings & compete." },
  { key: "zone_owner", label: "Zone Owner", summary: "List your facility & manage bookings." },
  { key: "org_rep", label: "Organization", summary: "Build your esports org & team rosters." },
  { key: "tournament_organizer", label: "Organizer", summary: "Host tournaments & record match results." },
] as const;

export function InteractiveRoleBar() {
  const [selected, setSelected] = useState(0);
  const current = ROLES[selected];

  return (
    <div className="flex flex-col items-center text-center space-y-6">
      <div className="space-y-2">
        <h2 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
          Ready to play, connect, and grow?
        </h2>
        <p className="text-sm text-gebeta-muted max-w-xl mx-auto">
          {current.summary}
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2 rounded-full bg-gebeta-charcoal/80 p-1.5 ring-1 ring-white/10">
        {ROLES.map((r, idx) => (
          <button
            key={r.key}
            type="button"
            onClick={() => setSelected(idx)}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-semibold transition-all",
              selected === idx
                ? "bg-gebeta-gold text-gebeta-black"
                : "text-gray-300 hover:text-white"
            )}
          >
            {r.label}
          </button>
        ))}
      </div>

      <Link
        href={`/register?role=${current.key}`}
        className="inline-flex items-center gap-2 rounded-xl bg-gebeta-gold px-7 py-3.5 text-sm font-bold text-gebeta-black hover:bg-gebeta-gold-light transition-all shadow-lg"
      >
        <span>Join as {current.label}</span>
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
