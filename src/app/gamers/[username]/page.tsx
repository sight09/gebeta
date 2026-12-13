import { notFound } from "next/navigation";
import { Award, Gamepad2, MapPin, Shield, Users } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUserContext, ROLE_LABELS } from "@/lib/auth/rbac";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { readDemoStore } from "@/lib/demo/store";
import { ReportButton } from "@/components/ui/ReportModal";
import { ConnectButton } from "@/components/gamers/ConnectButton";
import type { Profile } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function GamerProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const authCtx = await getCurrentUserContext();

  let profile: Profile;
  let followersCount = 0;
  let followingCount = 0;
  let isConnected = false;
  let communityLinks: Array<{ id: string; name: string; slug: string }> = [];

  if (isDemoModeEnabled()) {
    const store = readDemoStore();
    const found = store.profiles.find(
      (p) => p.username.toLowerCase() === username.toLowerCase() && !p.is_suspended
    );
    if (!found) notFound();
    profile = found;
    followersCount = store.connections.filter((c) => c.following_id === found.id).length;
    followingCount = store.connections.filter((c) => c.follower_id === found.id).length;
    isConnected = Boolean(
      authCtx &&
        store.connections.some(
          (c) => c.follower_id === authCtx.userId && c.following_id === found.id
        )
    );
    communityLinks = store.communityMembers
      .filter((m) => m.profile_id === found.id)
      .map((m) => store.communities.find((c) => c.id === m.community_id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .map((c) => ({ id: c.id, name: c.name, slug: c.slug }));
  } else {
    const supabase = await createServerSupabaseClient();
    if (!supabase) notFound();

    const { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .eq("username", username.toLowerCase())
      .single();

    if (!profileData || profileData.is_suspended) notFound();
    profile = profileData as Profile;

    const [f1, f2, existingConn, memberships] = await Promise.all([
      supabase
        .from("gamer_connections")
        .select("*", { count: "exact", head: true })
        .eq("following_id", profile.id),
      supabase
        .from("gamer_connections")
        .select("*", { count: "exact", head: true })
        .eq("follower_id", profile.id),
      authCtx
        ? supabase
            .from("gamer_connections")
            .select("id")
            .eq("follower_id", authCtx.userId)
            .eq("following_id", profile.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("community_members")
        .select("communities(id, name, slug)")
        .eq("profile_id", profile.id)
        .limit(8),
    ]);

    followersCount = f1.count ?? 0;
    followingCount = f2.count ?? 0;
    isConnected = Boolean(existingConn.data);
    communityLinks = (memberships.data ?? [])
      .map((m) => m.communities as unknown as { id: string; name: string; slug: string } | null)
      .filter((c): c is { id: string; name: string; slug: string } => Boolean(c));
  }

  const isOwnProfile = authCtx?.userId === profile.id;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="rounded-2xl border border-gebeta-border bg-gebeta-charcoal p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-gebeta-gold/40 bg-gebeta-black font-display text-2xl font-bold text-gebeta-gold">
              {profile.display_name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-white">
                {profile.display_name}
              </h1>
              <p className="text-sm text-gebeta-gold">@{profile.username}</p>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-gebeta-muted">
                <span>{ROLE_LABELS[profile.role]}</span>
                {profile.city && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {profile.city}, {profile.country}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {!isOwnProfile && (
              <>
                <ConnectButton
                  targetProfileId={profile.id}
                  initialConnected={isConnected}
                  isLoggedIn={Boolean(authCtx)}
                />
                <ReportButton
                  targetType="profile"
                  targetId={profile.id}
                  targetName={`@${profile.username}`}
                />
              </>
            )}
          </div>
        </div>

        {profile.bio && (
          <p className="mt-5 text-sm text-gray-300 leading-relaxed">{profile.bio}</p>
        )}

        <div className="mt-5 flex flex-wrap gap-6 border-t border-gebeta-border pt-4 text-xs text-gray-300">
          <span>
            <strong className="text-white">{followersCount ?? 0}</strong> Followers
          </span>
          <span>
            <strong className="text-white">{followingCount ?? 0}</strong> Following
          </span>
          {(profile.is_minor || profile.hide_contact_info) && (
            <span className="inline-flex items-center gap-1 text-emerald-300">
              <Shield className="h-3.5 w-3.5" />
              Contact privacy protected
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-3">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-white">
            <Gamepad2 className="h-4 w-4 text-gebeta-gold" />
            Favorite Games &amp; Interests
          </h2>
          {profile.favorite_games.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {profile.favorite_games.map((g) => (
                <span
                  key={g}
                  className="rounded-lg border border-gebeta-border bg-gebeta-black px-2.5 py-1 text-xs text-gray-200"
                >
                  {g}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gebeta-muted">No favorite games listed yet.</p>
          )}
          {profile.gaming_interests.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2">
              {profile.gaming_interests.map((i) => (
                <span
                  key={i}
                  className="rounded-full bg-gebeta-gold/10 px-2.5 py-0.5 text-[11px] text-gebeta-gold-light"
                >
                  {i}
                </span>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-3">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-white">
            <Users className="h-4 w-4 text-gebeta-gold" />
            Communities
          </h2>
          {communityLinks.length > 0 ? (
            <ul className="space-y-2 text-xs">
              {communityLinks.map((comm) => (
                <li key={comm.id}>
                  <a
                    href={`/communities/${comm.slug}`}
                    className="text-gebeta-gold-light hover:underline"
                  >
                    {comm.name}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-gebeta-muted">No communities joined yet.</p>
          )}
        </section>
      </div>

      {Array.isArray(profile.achievements) && profile.achievements.length > 0 && (
        <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-3">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-white">
            <Award className="h-4 w-4 text-gebeta-gold" />
            Achievements
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {profile.achievements.map((ach, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-gebeta-border bg-gebeta-black p-3 text-xs"
              >
                <div className="font-semibold text-white">{ach.title}</div>
                {ach.description && (
                  <p className="mt-1 text-gebeta-muted">{ach.description}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
