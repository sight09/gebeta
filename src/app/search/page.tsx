import Link from "next/link";
import { Search } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { readDemoStore } from "@/lib/demo/store";
import { SupabaseSetupNotice } from "@/components/ui/SupabaseSetupNotice";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Search GEBETA",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q: rawQ } = await searchParams;
  const q = rawQ?.trim() ?? "";
  const demoMode = isDemoModeEnabled();
  const configured = isSupabaseConfigured();

  let zones: Array<{ id: string; slug: string; name: string; city: string }> = [];
  let tournaments: Array<{ id: string; slug: string; title: string; game_title: string }> = [];
  let communities: Array<{ id: string; slug: string; name: string; focus_game: string | null }> = [];
  let organizations: Array<{ id: string; slug: string; name: string; city: string | null }> = [];
  let games: Array<{ id: string; slug: string; title: string; category: string }> = [];
  let profiles: Array<{ id: string; username: string; display_name: string; city: string | null }> = [];

  if (demoMode && q.length >= 2) {
    const store = readDemoStore();
    const ql = q.toLowerCase();
    zones = store.zones
      .filter((z) => z.verification_status === "verified" && (z.name.toLowerCase().includes(ql) || z.city.toLowerCase().includes(ql)))
      .slice(0, 8);
    tournaments = store.tournaments
      .filter((t) => t.status !== "draft" && (t.title.toLowerCase().includes(ql) || t.game_title.toLowerCase().includes(ql)))
      .slice(0, 8);
    communities = store.communities
      .filter((c) => c.moderation_status === "active" && (c.name.toLowerCase().includes(ql) || (c.focus_game ?? "").toLowerCase().includes(ql)))
      .slice(0, 8);
    organizations = store.organizations
      .filter((o) => o.verification_status === "verified" && o.name.toLowerCase().includes(ql))
      .slice(0, 8);
    games = store.games
      .filter((g) => g.approval_status === "verified" && (g.title.toLowerCase().includes(ql) || g.category.toLowerCase().includes(ql)))
      .slice(0, 8);
    profiles = store.profiles
      .filter((p) => !p.is_suspended && (p.username.toLowerCase().includes(ql) || p.display_name.toLowerCase().includes(ql)))
      .slice(0, 8);
  } else if (configured && q.length >= 2) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const pattern = `%${q}%`;
      const [zRes, tRes, cRes, oRes, gRes, pRes] = await Promise.all([
        supabase
          .from("gaming_zones")
          .select("id, slug, name, city")
          .eq("verification_status", "verified")
          .eq("is_active", true)
          .or(`name.ilike.${pattern},city.ilike.${pattern}`)
          .limit(8),
        supabase
          .from("tournaments")
          .select("id, slug, title, game_title")
          .neq("status", "draft")
          .or(`title.ilike.${pattern},game_title.ilike.${pattern}`)
          .limit(8),
        supabase
          .from("communities")
          .select("id, slug, name, focus_game")
          .eq("moderation_status", "active")
          .eq("is_public", true)
          .or(`name.ilike.${pattern},focus_game.ilike.${pattern}`)
          .limit(8),
        supabase
          .from("organizations")
          .select("id, slug, name, city")
          .eq("verification_status", "verified")
          .ilike("name", pattern)
          .limit(8),
        supabase
          .from("games")
          .select("id, slug, title, category")
          .eq("approval_status", "verified")
          .or(`title.ilike.${pattern},category.ilike.${pattern}`)
          .limit(8),
        supabase
          .from("profiles")
          .select("id, username, display_name, city")
          .eq("is_suspended", false)
          .or(`username.ilike.${pattern},display_name.ilike.${pattern}`)
          .limit(8),
      ]);

      zones = zRes.data ?? [];
      tournaments = tRes.data ?? [];
      communities = cRes.data ?? [];
      organizations = oRes.data ?? [];
      games = gRes.data ?? [];
      profiles = pRes.data ?? [];
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">
          Search GEBETA
        </h1>
        <p className="mt-1 text-sm text-gebeta-muted">
          Search verified gaming zones, tournaments, communities, organizations, Ethiopian
          games, and gamer profiles.
        </p>
      </div>

      {!configured && !demoMode && <SupabaseSetupNotice />}

      <form method="GET" action="/search" className="flex gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-gebeta-muted" />
          <input
            type="text"
            name="q"
            defaultValue={q}
            minLength={2}
            placeholder="Search by name, game, city, or username..."
            className="w-full rounded-xl border border-gebeta-border bg-gebeta-charcoal pl-10 pr-4 py-2.5 text-sm text-white focus:border-gebeta-gold focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-gebeta-gold px-6 py-2.5 text-sm font-semibold text-gebeta-black hover:bg-gebeta-gold-light"
        >
          Search
        </button>
      </form>

      {q.length >= 2 && (
        <div className="grid gap-6 md:grid-cols-2">
          <SearchGroup
            title="Gaming Zones"
            items={zones.map((z) => ({
              id: z.id,
              label: z.name,
              sub: z.city,
              href: `/zones/${z.slug}`,
            }))}
          />
          <SearchGroup
            title="Tournaments"
            items={tournaments.map((t) => ({
              id: t.id,
              label: t.title,
              sub: t.game_title,
              href: `/tournaments/${t.slug}`,
            }))}
          />
          <SearchGroup
            title="Communities"
            items={communities.map((c) => ({
              id: c.id,
              label: c.name,
              sub: c.focus_game ?? "Community",
              href: `/communities/${c.slug}`,
            }))}
          />
          <SearchGroup
            title="Organizations"
            items={organizations.map((o) => ({
              id: o.id,
              label: o.name,
              sub: o.city ?? "Organization",
              href: `/organizations/${o.slug}`,
            }))}
          />
          <SearchGroup
            title="Ethiopian Games"
            items={games.map((g) => ({
              id: g.id,
              label: g.title,
              sub: g.category,
              href: `/games/${g.slug}`,
            }))}
          />
          <SearchGroup
            title="Gamers"
            items={profiles.map((p) => ({
              id: p.id,
              label: `${p.display_name} (@${p.username})`,
              sub: p.city ?? "Gamer",
              href: `/gamers/${p.username}`,
            }))}
          />
        </div>
      )}
    </div>
  );
}

function SearchGroup({
  title,
  items,
}: {
  title: string;
  items: Array<{ id: string; label: string; sub: string; href: string }>;
}) {
  return (
    <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-5 space-y-3">
      <h2 className="font-display text-sm font-bold uppercase tracking-wider text-gebeta-gold">
        {title} ({items.length})
      </h2>
      {items.length > 0 ? (
        <ul className="space-y-2 text-xs">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={item.href}
                className="flex items-center justify-between rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 hover:border-gebeta-gold/60"
              >
                <span className="font-medium text-white">{item.label}</span>
                <span className="text-gebeta-muted">{item.sub}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-gebeta-muted">No matching {title.toLowerCase()}.</p>
      )}
    </section>
  );
}
