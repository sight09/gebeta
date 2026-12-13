import Link from "next/link";
import { Building2, MapPin, ShieldCheck, Users } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getCurrentUserContext } from "@/lib/auth/rbac";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { readDemoStore } from "@/lib/demo/store";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SupabaseSetupNotice } from "@/components/ui/SupabaseSetupNotice";
import { CreateCommunityForm } from "@/components/communities/CreateCommunityForm";
import type { Community, Organization } from "@/types/database";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Communities & Organizations",
};

export default async function CommunitiesPage() {
  const demoMode = isDemoModeEnabled();
  const configured = isSupabaseConfigured();
  const authCtx = await getCurrentUserContext();

  let communities: Community[] = [];
  let organizations: Organization[] = [];

  if (demoMode) {
    const store = readDemoStore();
    communities = store.communities.filter(
      (c) => c.moderation_status === "active" && c.is_public
    );
    organizations = store.organizations.filter(
      (o) => o.verification_status === "verified"
    );
  } else if (configured) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const [commRes, orgRes] = await Promise.all([
        supabase
          .from("communities")
          .select("*")
          .eq("moderation_status", "active")
          .eq("is_public", true)
          .order("created_at", { ascending: false }),
        supabase
          .from("organizations")
          .select("*")
          .eq("verification_status", "verified")
          .order("created_at", { ascending: false }),
      ]);
      communities = (commRes.data as Community[]) ?? [];
      organizations = (orgRes.data as Organization[]) ?? [];
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Gaming Communities &amp; Organizations
          </h1>
          <p className="mt-1 text-sm text-gebeta-muted">
            Discover Ethiopian gaming groups, university clubs, and verified esports
            organizations.
          </p>
        </div>
        <Link
          href="/dashboard/organization"
          className="rounded-lg border border-gebeta-gold/50 px-4 py-2 text-xs font-semibold text-gebeta-gold-light hover:bg-gebeta-surface"
        >
          Manage Organization
        </Link>
      </div>

      {!configured && !demoMode && <SupabaseSetupNotice />}

      <CreateCommunityForm isLoggedIn={Boolean(authCtx)} />

      {/* Communities */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
          <Users className="h-5 w-5 text-gebeta-gold" />
          Active Communities
        </h2>

        {communities.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {communities.map((c) => (
              <Link
                key={c.id}
                href={`/communities/${c.slug}`}
                className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-5 hover:border-gebeta-gold/60 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-gebeta-gold">
                      {c.focus_game ?? "Multi-Game"}
                    </span>
                    {c.city && (
                      <span className="inline-flex items-center gap-1 text-gebeta-muted">
                        <MapPin className="h-3 w-3" /> {c.city}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold text-white">
                    {c.name}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-xs text-gebeta-muted">
                    {c.description}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-gebeta-border text-xs font-semibold text-gebeta-gold">
                  Open Community &rarr;
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-gebeta-border bg-gebeta-charcoal/50 p-8 text-center text-sm text-gebeta-muted">
            No public gaming communities created yet.
          </div>
        )}
      </section>

      {/* Verified Organizations */}
      <section className="space-y-4 border-t border-gebeta-border pt-8">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
          <Building2 className="h-5 w-5 text-gebeta-gold" />
          Verified Esports Organizations
        </h2>

        {organizations.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {organizations.map((org) => (
              <Link
                key={org.id}
                href={`/organizations/${org.slug}`}
                className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-5 hover:border-gebeta-gold/60 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs uppercase tracking-wide text-gebeta-gold">
                    {org.org_type.replace(/_/g, " ")}
                  </span>
                  <StatusBadge
                    status={org.verification_status}
                    customLabel="Official Org"
                  />
                </div>
                <h3 className="mt-2 font-display text-lg font-bold text-white">
                  {org.name}
                </h3>
                <p className="mt-2 line-clamp-2 text-xs text-gebeta-muted">
                  {org.description}
                </p>
                {org.city && (
                  <p className="mt-3 text-xs text-gray-300 flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                    {org.city}
                  </p>
                )}
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-gebeta-border bg-gebeta-charcoal/50 p-8 text-center text-sm text-gebeta-muted">
            No verified organizations listed yet. Organization representatives can submit
            their organization for admin verification from the Organization Dashboard.
          </div>
        )}
      </section>
    </div>
  );
}
