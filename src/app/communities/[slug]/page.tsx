import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, Megaphone, Users } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUserContext } from "@/lib/auth/rbac";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { readDemoStore } from "@/lib/demo/store";
import { formatDate } from "@/lib/utils";
import { ReportButton } from "@/components/ui/ReportModal";
import { JoinCommunityButton } from "@/components/communities/JoinCommunityButton";
import type { Announcement, Community } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function CommunityDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const authCtx = await getCurrentUserContext();

  let typed: Community & { profiles?: { username: string; display_name: string } | null };
  let memberCount = 0;
  let initialJoined = false;
  let announcements: Announcement[] = [];

  if (isDemoModeEnabled()) {
    const store = readDemoStore();
    const found = store.communities.find((c) => c.slug === slug);
    if (!found) notFound();
    const creator = store.profiles.find((p) => p.id === found.creator_id);
    typed = {
      ...found,
      profiles: creator
        ? { username: creator.username, display_name: creator.display_name }
        : null,
    };
    memberCount = store.communityMembers.filter((m) => m.community_id === found.id).length;
    initialJoined = Boolean(
      authCtx &&
        store.communityMembers.some(
          (m) => m.community_id === found.id && m.profile_id === authCtx.userId
        )
    );
    announcements = store.announcements.filter(
      (a) => a.scope === "community" && a.scope_id === found.id
    );
  } else {
    const supabase = await createServerSupabaseClient();
    if (!supabase) notFound();

    const { data: community } = await supabase
      .from("communities")
      .select("*, profiles!communities_creator_id_fkey(username, display_name)")
      .eq("slug", slug)
      .single();

    if (!community) notFound();
    typed = community as Community & {
      profiles?: { username: string; display_name: string } | null;
    };

    const [{ count }, membershipRes, announcementsRes] = await Promise.all([
      supabase
        .from("community_members")
        .select("*", { count: "exact", head: true })
        .eq("community_id", typed.id),
      authCtx
        ? supabase
            .from("community_members")
            .select("id")
            .eq("community_id", typed.id)
            .eq("profile_id", authCtx.userId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("announcements")
        .select("*")
        .eq("scope", "community")
        .eq("scope_id", typed.id)
        .order("published_at", { ascending: false }),
    ]);

    memberCount = count ?? 0;
    initialJoined = Boolean(membershipRes.data);
    announcements = (announcementsRes.data as Announcement[]) ?? [];
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex items-center justify-between">
        <Link href="/communities" className="text-xs text-gebeta-gold hover:underline">
          &larr; Back to Communities
        </Link>
        <ReportButton
          targetType="community"
          targetId={typed.id}
          targetName={typed.name}
        />
      </div>

      <div className="rounded-2xl border border-gebeta-border bg-gebeta-charcoal p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="text-xs font-semibold text-gebeta-gold">
              {typed.focus_game ?? "Gaming Community"}
            </span>
            <h1 className="mt-1 font-display text-3xl font-bold text-white">
              {typed.name}
            </h1>
            <div className="mt-2 flex flex-wrap gap-4 text-xs text-gebeta-muted">
              {typed.city && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-gebeta-gold" />
                  {typed.city}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5 text-gebeta-gold" />
                {memberCount ?? 0} members
              </span>
            </div>
          </div>

          <JoinCommunityButton
            communityId={typed.id}
            initialJoined={initialJoined}
            isLoggedIn={Boolean(authCtx)}
          />
        </div>

        <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-line">
          {typed.description}
        </p>
      </div>

      <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-4">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
          <Megaphone className="h-5 w-5 text-gebeta-gold" />
          Community Announcements
        </h2>
        {announcements.length > 0 ? (
          <div className="space-y-3">
            {announcements.map((a) => (
              <div
                key={a.id}
                className="rounded-lg border border-gebeta-border bg-gebeta-black p-4"
              >
                <div className="flex items-center justify-between text-xs">
                  <h3 className="font-semibold text-white">{a.title}</h3>
                  <span className="text-gebeta-muted">{formatDate(a.published_at)}</span>
                </div>
                <p className="mt-2 text-xs text-gray-300">{a.body}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gebeta-muted">No announcements posted yet.</p>
        )}
      </section>
    </div>
  );
}
