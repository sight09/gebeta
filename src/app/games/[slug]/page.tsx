import Link from "next/link";
import { notFound } from "next/navigation";
import { Code2, ExternalLink, Globe, MapPin } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSafeHttpUrl } from "@/lib/utils";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { readDemoStore } from "@/lib/demo/store";
import { ReportButton } from "@/components/ui/ReportModal";
import type { EthiopianGame, GameDeveloper } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function GameDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let typed: EthiopianGame & { game_developers?: GameDeveloper | null };

  if (isDemoModeEnabled()) {
    const store = readDemoStore();
    const found = store.games.find((g) => g.slug === slug);
    if (!found) notFound();
    typed = {
      ...found,
      game_developers: store.developers.find((d) => d.id === found.developer_id) ?? null,
    };
  } else {
    const supabase = await createServerSupabaseClient();
    if (!supabase) notFound();

    const { data: game } = await supabase
      .from("games")
      .select("*, game_developers(*)")
      .eq("slug", slug)
      .single();

    if (!game) notFound();
    typed = game as EthiopianGame & {
      game_developers?: GameDeveloper | null;
    };
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex items-center justify-between">
        <Link href="/games" className="text-xs text-gebeta-gold hover:underline">
          &larr; Back to Ethiopian Games
        </Link>
        <ReportButton targetType="game" targetId={typed.id} targetName={typed.title} />
      </div>

      <div className="rounded-2xl border border-gebeta-border bg-gebeta-charcoal p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded bg-gebeta-black px-2.5 py-1 font-semibold text-gebeta-gold">
                {typed.category}
              </span>
              <span className="capitalize text-gebeta-muted">
                {typed.release_status.replace(/_/g, " ")}
              </span>
            </div>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-white">
              {typed.title}
            </h1>
            {typed.tagline && (
              <p className="mt-1 text-sm text-gray-300">{typed.tagline}</p>
            )}
          </div>

          {isSafeHttpUrl(typed.play_url) && (
            <a
              href={typed.play_url!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-gebeta-gold px-5 py-2.5 text-sm font-semibold text-gebeta-black hover:bg-gebeta-gold-light"
            >
              <span>Play / View Project</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>

        <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-line">
          {typed.description}
        </p>

        <div className="flex flex-wrap gap-2 pt-2">
          {typed.platforms.map((p) => (
            <span
              key={p}
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-1 text-xs text-gray-200"
            >
              {p}
            </span>
          ))}
        </div>
      </div>

      {typed.game_developers && (
        <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <Code2 className="h-5 w-5 text-gebeta-gold" />
            Developer: {typed.game_developers.name}
          </h2>
          {typed.game_developers.bio && (
            <p className="text-xs text-gebeta-muted">{typed.game_developers.bio}</p>
          )}
          <div className="flex flex-wrap gap-4 pt-1 text-xs text-gray-300">
            {typed.game_developers.city && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-gebeta-gold" />
                {typed.game_developers.city}
              </span>
            )}
            {isSafeHttpUrl(typed.game_developers.website_url) && (
              <a
                href={typed.game_developers.website_url!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-gebeta-gold hover:underline"
              >
                <Globe className="h-3.5 w-3.5" />
                Website
              </a>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
