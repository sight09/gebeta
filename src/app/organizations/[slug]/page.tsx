import Link from "next/link";
import { notFound } from "next/navigation";
import { Globe, MapPin, ShieldCheck, Users } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSafeHttpUrl } from "@/lib/utils";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { readDemoStore } from "@/lib/demo/store";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ReportButton } from "@/components/ui/ReportModal";
import type { Organization, Team } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function OrganizationDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let typed: Organization;
  let teamList: Team[] = [];

  if (isDemoModeEnabled()) {
    const store = readDemoStore();
    const found = store.organizations.find((o) => o.slug === slug);
    if (!found) notFound();
    typed = found;
    teamList = store.teams.filter((t) => t.organization_id === found.id);
  } else {
    const supabase = await createServerSupabaseClient();
    if (!supabase) notFound();

    const { data: org } = await supabase
      .from("organizations")
      .select("*")
      .eq("slug", slug)
      .single();

    if (!org) notFound();
    typed = org as Organization;

    const { data: teams } = await supabase
      .from("teams")
      .select("*")
      .eq("organization_id", typed.id);

    teamList = (teams as Team[]) ?? [];
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex items-center justify-between">
        <Link href="/communities" className="text-xs text-gebeta-gold hover:underline">
          &larr; Back to Organizations
        </Link>
        <ReportButton
          targetType="organization"
          targetId={typed.id}
          targetName={typed.name}
        />
      </div>

      <div className="rounded-2xl border border-gebeta-border bg-gebeta-charcoal p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <StatusBadge
            status={typed.verification_status}
            customLabel={
              typed.verification_status === "verified"
                ? "Verified Organization"
                : typed.verification_status
            }
          />
          <span className="text-xs uppercase tracking-wider text-gebeta-gold">
            {typed.org_type.replace(/_/g, " ")}
          </span>
        </div>

        <h1 className="font-display text-3xl font-bold text-white">{typed.name}</h1>
        <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-line">
          {typed.description}
        </p>

        <div className="flex flex-wrap gap-5 pt-2 text-xs text-gebeta-muted">
          {typed.city && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-gebeta-gold" />
              {typed.city}
            </span>
          )}
          {isSafeHttpUrl(typed.website_url) && (
            <a
              href={typed.website_url!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-gebeta-gold hover:underline"
            >
              <Globe className="h-3.5 w-3.5" />
              Official Website
            </a>
          )}
        </div>
      </div>

      <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-4">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
          <Users className="h-5 w-5 text-gebeta-gold" />
          Teams ({teamList.length})
        </h2>
        {teamList.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {teamList.map((t) => (
              <div
                key={t.id}
                className="rounded-lg border border-gebeta-border bg-gebeta-black p-4 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">
                    [{t.tag}] {t.name}
                  </span>
                  <ShieldCheck className="h-4 w-4 text-gebeta-gold" />
                </div>
                <p className="mt-1 text-gebeta-muted">{t.game_title}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gebeta-muted">No teams listed under this organization yet.</p>
        )}
      </section>
    </div>
  );
}
