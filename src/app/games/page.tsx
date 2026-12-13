import Link from "next/link";
import { Code2, ExternalLink } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getCurrentUserContext } from "@/lib/auth/rbac";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { readDemoStore } from "@/lib/demo/store";
import { SupabaseSetupNotice } from "@/components/ui/SupabaseSetupNotice";
import { SubmitGameForm } from "@/components/games/SubmitGameForm";
import type { EthiopianGame } from "@/types/database";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Ethiopian Games",
};

type GameWithDeveloper = EthiopianGame & {
  game_developers?: { name: string; city: string | null } | null;
};

export default async function GamesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const params = await searchParams;
  const category = params.category?.trim() ?? "";
  const q = params.q?.trim() ?? "";

  const demoMode = isDemoModeEnabled();
  const configured = isSupabaseConfigured();
  const authCtx = await getCurrentUserContext();
  let games: GameWithDeveloper[] = [];

  if (demoMode) {
    const store = readDemoStore();
    games = store.games
      .filter((g) => g.approval_status === "verified")
      .map((g) => {
        const dev = store.developers.find((d) => d.id === g.developer_id);
        return {
          ...g,
          game_developers: dev ? { name: dev.name, city: dev.city } : null,
        };
      });
    if (category) {
      const cf = category.toLowerCase();
      games = games.filter((g) => g.category.toLowerCase().includes(cf));
    }
    if (q) {
      const qf = q.toLowerCase();
      games = games.filter(
        (g) => g.title.toLowerCase().includes(qf) || g.description.toLowerCase().includes(qf)
      );
    }
  } else if (configured) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      let query = supabase
        .from("games")
        .select("*, game_developers(name, city)")
        .eq("approval_status", "verified")
        .order("created_at", { ascending: false });

      if (category) query = query.ilike("category", `%${category}%`);
      if (q) query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%`);

      const { data } = await query;
      games = (data as GameWithDeveloper[]) ?? [];
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">
          Ethiopian Game Discovery
        </h1>
        <p className="mt-1 text-sm text-gebeta-muted">
          Showcase of games built by Ethiopian developers and indie studios. Submitting a
          game does not imply an official GEBETA partnership unless verified.
        </p>
      </div>

      {!configured && !demoMode && <SupabaseSetupNotice />}

      <SubmitGameForm isLoggedIn={Boolean(authCtx)} />

      <form
        method="GET"
        action="/games"
        className="flex flex-wrap gap-3 rounded-xl border border-gebeta-border bg-gebeta-charcoal p-4"
      >
        <input
          type="text"
          name="q"
          defaultValue={q}
          placeholder="Search Ethiopian games..."
          className="flex-1 min-w-[200px] rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
        />
        <input
          type="text"
          name="category"
          defaultValue={category}
          placeholder="Category (e.g. Action, Puzzle)"
          className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-lg bg-gebeta-gold px-4 py-2 text-sm font-semibold text-gebeta-black"
        >
          Search
        </button>
      </form>

      {games.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {games.map((g) => (
            <Link
              key={g.id}
              href={`/games/${g.slug}`}
              className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-5 hover:border-gebeta-gold/60 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-gebeta-gold">{g.category}</span>
                  <span className="capitalize text-gebeta-muted">
                    {g.release_status.replace(/_/g, " ")}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-lg font-bold text-white">
                  {g.title}
                </h3>
                <p className="mt-1 text-xs text-gray-300">
                  Developer: {g.game_developers?.name ?? "Independent"}
                </p>
                <p className="mt-2 line-clamp-2 text-xs text-gebeta-muted">
                  {g.tagline ?? g.description}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-gebeta-border flex items-center justify-between text-xs">
                <span className="text-gebeta-muted">{g.platforms.join(", ")}</span>
                <span className="inline-flex items-center gap-1 font-semibold text-gebeta-gold">
                  View <ExternalLink className="h-3 w-3" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-gebeta-border bg-gebeta-charcoal/50 p-10 text-center space-y-2">
          <Code2 className="mx-auto h-7 w-7 text-gebeta-gold" />
          <p className="text-sm text-gray-200">
            No approved Ethiopian games listed yet.
          </p>
          <p className="text-xs text-gebeta-muted">
            Sign in above to submit your project for community showcase.
          </p>
        </div>
      )}
    </div>
  );
}
