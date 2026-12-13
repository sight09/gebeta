"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ETHIOPIAN_CITIES } from "@/lib/utils";
import type { Organization, Team } from "@/types/database";

export function OrganizationDashboardClient({
  organizations,
  teams,
}: {
  organizations: Organization[];
  teams: Team[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [orgType, setOrgType] = useState("esports_org");
  const [city, setCity] = useState("Addis Ababa");
  const [website, setWebsite] = useState("");
  const [description, setDescription] = useState("");
  const [orgMsg, setOrgMsg] = useState<string | null>(null);

  const [teamName, setTeamName] = useState("");
  const [teamTag, setTeamTag] = useState("");
  const [teamGame, setTeamGame] = useState("");
  const [teamOrgId, setTeamOrgId] = useState(organizations[0]?.id ?? "");
  const [teamMsg, setTeamMsg] = useState<string | null>(null);

  async function createOrg(e: React.FormEvent) {
    e.preventDefault();
    setOrgMsg(null);
    const res = await fetch("/api/organizations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        org_type: orgType,
        city,
        website_url: website,
        description,
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setName("");
      setDescription("");
      setOrgMsg("Organization submitted for administrator verification.");
      router.refresh();
    } else {
      setOrgMsg(d.error ?? "Unable to create organization.");
    }
  }

  async function createTeam(e: React.FormEvent) {
    e.preventDefault();
    setTeamMsg(null);
    const res = await fetch("/api/teams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: teamName,
        tag: teamTag,
        game_title: teamGame,
        organization_id: teamOrgId || null,
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setTeamName("");
      setTeamTag("");
      setTeamGame("");
      setTeamMsg("Team created.");
      router.refresh();
    } else {
      setTeamMsg(d.error ?? "Unable to create team.");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <section className="lg:col-span-7 space-y-6">
        <div className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">
            My Organizations ({organizations.length})
          </h2>
          {organizations.length > 0 ? (
            <div className="space-y-3">
              {organizations.map((org) => (
                <div
                  key={org.id}
                  className="rounded-lg border border-gebeta-border bg-gebeta-black p-4 text-xs flex items-center justify-between"
                >
                  <div>
                    <Link
                      href={`/organizations/${org.slug}`}
                      className="text-sm font-semibold text-white hover:text-gebeta-gold"
                    >
                      {org.name}
                    </Link>
                    <p className="text-gebeta-muted mt-0.5">{org.city ?? "Ethiopia"}</p>
                  </div>
                  <StatusBadge status={org.verification_status} />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gebeta-muted">No organizations registered yet.</p>
          )}
        </div>

        <div className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">
            Teams ({teams.length})
          </h2>
          {teams.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {teams.map((t) => (
                <div
                  key={t.id}
                  className="rounded-lg border border-gebeta-border bg-gebeta-black p-3.5 text-xs"
                >
                  <div className="font-semibold text-white">
                    [{t.tag}] {t.name}
                  </div>
                  <div className="text-gebeta-muted mt-1">{t.game_title}</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gebeta-muted">No teams created yet.</p>
          )}
        </div>
      </section>

      <section className="lg:col-span-5 space-y-6">
        <form
          onSubmit={createOrg}
          className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-3 text-xs"
        >
          <h3 className="flex items-center gap-1.5 font-display text-base font-bold text-white">
            <Plus className="h-4 w-4 text-gebeta-gold" /> Register Organization
          </h3>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Organization name"
            className="w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white"
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <select
              value={orgType}
              onChange={(e) => setOrgType(e.target.value)}
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white"
            >
              <option value="esports_org">Esports Organization</option>
              <option value="gaming_club">Gaming Club</option>
              <option value="university_club">University Club</option>
              <option value="developer_collective">Developer Collective</option>
              <option value="sponsor">Sponsor / Partner</option>
            </select>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white"
            >
              {ETHIOPIAN_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <input
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder="Website URL (https://...)"
            className="w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white"
          />
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Organization mission, games, and activities..."
            className="w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white"
          />
          {orgMsg && <p className="text-gebeta-gold-light">{orgMsg}</p>}
          <button
            type="submit"
            className="w-full rounded-lg bg-gebeta-gold px-4 py-2 font-semibold text-gebeta-black"
          >
            Submit Organization
          </button>
        </form>

        <form
          onSubmit={createTeam}
          className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-3 text-xs"
        >
          <h3 className="font-display text-base font-bold text-white">Create Team</h3>
          <div className="grid gap-2 sm:grid-cols-3">
            <input
              required
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="Team name"
              className="sm:col-span-2 rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white"
            />
            <input
              required
              maxLength={8}
              value={teamTag}
              onChange={(e) => setTeamTag(e.target.value)}
              placeholder="TAG"
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white uppercase"
            />
          </div>
          <input
            required
            value={teamGame}
            onChange={(e) => setTeamGame(e.target.value)}
            placeholder="Main game (e.g. Valorant)"
            className="w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white"
          />
          {organizations.length > 0 && (
            <select
              value={teamOrgId}
              onChange={(e) => setTeamOrgId(e.target.value)}
              className="w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white"
            >
              <option value="">Independent Team</option>
              {organizations.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          )}
          {teamMsg && <p className="text-gebeta-gold-light">{teamMsg}</p>}
          <button
            type="submit"
            className="w-full rounded-lg border border-gebeta-gold px-4 py-2 font-semibold text-gebeta-gold-light hover:bg-gebeta-black"
          >
            Create Team
          </button>
        </form>
      </section>
    </div>
  );
}
