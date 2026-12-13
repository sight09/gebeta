"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type {
  Community,
  EthiopianGame,
  GamingZone,
  Organization,
  Profile,
  Report,
  Tournament,
} from "@/types/database";

export function AdminDashboardClient({
  counts,
  zones,
  organizations,
  games,
  profiles,
  communities,
  tournaments,
  reports,
}: {
  counts: {
    users: number;
    zones: number;
    bookings: number;
    tournaments: number;
  };
  zones: GamingZone[];
  organizations: Organization[];
  games: EthiopianGame[];
  profiles: Profile[];
  communities: Community[];
  tournaments: Tournament[];
  reports: Report[];
}) {
  const router = useRouter();
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [annMsg, setAnnMsg] = useState<string | null>(null);

  async function moderate(payload: Record<string, unknown>) {
    const res = await fetch("/api/admin/moderate", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) router.refresh();
  }

  async function postPlatformAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    setAnnMsg(null);
    const res = await fetch("/api/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scope: "platform",
        title: annTitle,
        body: annBody,
        is_pinned: true,
      }),
    });
    if (res.ok) {
      setAnnTitle("");
      setAnnBody("");
      setAnnMsg("Platform announcement published.");
      router.refresh();
    } else {
      const d = await res.json();
      setAnnMsg(d.error ?? "Failed to publish.");
    }
  }

  return (
    <div className="space-y-8">
      {/* Real Platform Metrics */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-4">
          <div className="text-xs text-gebeta-muted">Registered Users</div>
          <div className="mt-1 font-display text-2xl font-bold text-white">
            {counts.users}
          </div>
        </div>
        <div className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-4">
          <div className="text-xs text-gebeta-muted">Total Gaming Zones</div>
          <div className="mt-1 font-display text-2xl font-bold text-white">
            {counts.zones}
          </div>
        </div>
        <div className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-4">
          <div className="text-xs text-gebeta-muted">Total Booking Requests</div>
          <div className="mt-1 font-display text-2xl font-bold text-white">
            {counts.bookings}
          </div>
        </div>
        <div className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-4">
          <div className="text-xs text-gebeta-muted">Tournaments</div>
          <div className="mt-1 font-display text-2xl font-bold text-white">
            {counts.tournaments}
          </div>
        </div>
      </div>

      {/* Gaming Zone Approvals */}
      <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-white">
          Gaming Zone Approvals ({zones.length})
        </h2>
        {zones.length > 0 ? (
          <div className="space-y-3">
            {zones.map((z) => (
              <div
                key={z.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gebeta-border bg-gebeta-black p-4 text-xs"
              >
                <div>
                  <div className="font-semibold text-sm text-white">{z.name}</div>
                  <div className="text-gebeta-muted">
                    {z.address}, {z.city}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={z.verification_status} />
                  <button
                    type="button"
                    onClick={() =>
                      moderate({
                        entity: "gaming_zone",
                        id: z.id,
                        verification_status: "verified",
                        pricing_verified: true,
                      })
                    }
                    className="rounded bg-ethiopia-green px-3 py-1 font-semibold text-white"
                  >
                    Verify
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      moderate({
                        entity: "gaming_zone",
                        id: z.id,
                        verification_status: "rejected",
                        rejection_reason: "Details require clarification.",
                      })
                    }
                    className="rounded bg-ethiopia-red px-3 py-1 font-semibold text-white"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gebeta-muted">No gaming zones submitted yet.</p>
        )}
      </section>

      {/* Organization Verification & Game Submissions */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">
            Organization Verification ({organizations.length})
          </h2>
          {organizations.length > 0 ? (
            <div className="space-y-2.5">
              {organizations.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-gebeta-border bg-gebeta-black p-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-white">{o.name}</div>
                    <div className="text-gebeta-muted">{o.org_type}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={o.verification_status} />
                    <button
                      type="button"
                      onClick={() =>
                        moderate({
                          entity: "organization",
                          id: o.id,
                          verification_status: "verified",
                        })
                      }
                      className="rounded bg-ethiopia-green px-2.5 py-1 font-semibold text-white"
                    >
                      Verify
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        moderate({
                          entity: "organization",
                          id: o.id,
                          verification_status: "rejected",
                        })
                      }
                      className="rounded bg-ethiopia-red px-2.5 py-1 font-semibold text-white"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gebeta-muted">No organizations pending review.</p>
          )}
        </section>

        <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">
            Ethiopian Game Submissions ({games.length})
          </h2>
          {games.length > 0 ? (
            <div className="space-y-2.5">
              {games.map((g) => (
                <div
                  key={g.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-gebeta-border bg-gebeta-black p-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-white">{g.title}</div>
                    <div className="text-gebeta-muted">{g.category}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={g.approval_status} />
                    <button
                      type="button"
                      onClick={() =>
                        moderate({
                          entity: "game",
                          id: g.id,
                          approval_status: "verified",
                        })
                      }
                      className="rounded bg-ethiopia-green px-2.5 py-1 font-semibold text-white"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        moderate({
                          entity: "game",
                          id: g.id,
                          approval_status: "rejected",
                        })
                      }
                      className="rounded bg-ethiopia-red px-2.5 py-1 font-semibold text-white"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gebeta-muted">No game submissions yet.</p>
          )}
        </section>
      </div>

      {/* Reports & User Management */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">
            Reports ({reports.length})
          </h2>
          {reports.length > 0 ? (
            <div className="space-y-2.5">
              {reports.map((r) => (
                <div
                  key={r.id}
                  className="rounded-lg border border-gebeta-border bg-gebeta-black p-3 text-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">
                      {r.target_type}: {r.reason}
                    </span>
                    <StatusBadge status={r.status} />
                  </div>
                  {r.details && <p className="text-gebeta-muted">{r.details}</p>}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        moderate({ entity: "report", id: r.id, status: "resolved" })
                      }
                      className="rounded bg-ethiopia-green px-2.5 py-1 text-white"
                    >
                      Resolve
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        moderate({ entity: "report", id: r.id, status: "dismissed" })
                      }
                      className="rounded border border-gebeta-border px-2.5 py-1 text-gray-300"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gebeta-muted">No open reports.</p>
          )}
        </section>

        <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">
            User Management ({profiles.length})
          </h2>
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {profiles.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gebeta-border bg-gebeta-black p-3 text-xs"
              >
                <div>
                  <span className="font-semibold text-white">{p.display_name}</span>
                  <span className="ml-1.5 text-gebeta-muted">@{p.username}</span>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={p.role}
                    onChange={(e) =>
                      moderate({ entity: "profile", id: p.id, role: e.target.value })
                    }
                    className="rounded border border-gebeta-border bg-gebeta-charcoal px-2 py-1 text-white"
                  >
                    <option value="gamer">Gamer</option>
                    <option value="zone_owner">Zone Owner</option>
                    <option value="org_rep">Org Rep</option>
                    <option value="tournament_organizer">Organizer</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      moderate({
                        entity: "profile",
                        id: p.id,
                        is_suspended: !p.is_suspended,
                      })
                    }
                    className={`rounded px-2.5 py-1 font-semibold ${
                      p.is_suspended
                        ? "bg-ethiopia-green text-white"
                        : "bg-ethiopia-red text-white"
                    }`}
                  >
                    {p.is_suspended ? "Unsuspend" : "Suspend"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Community & Tournament Moderation + Platform Announcements */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-white">
            Community &amp; Tournament Moderation
          </h2>
          <div className="space-y-2 text-xs">
            {communities.slice(0, 6).map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-lg border border-gebeta-border bg-gebeta-black p-2.5"
              >
                <span className="text-white">{c.name}</span>
                <div className="flex items-center gap-2">
                  <StatusBadge status={c.moderation_status} />
                  <button
                    type="button"
                    onClick={() =>
                      moderate({
                        entity: "community",
                        id: c.id,
                        moderation_status:
                          c.moderation_status === "suspended" ? "active" : "suspended",
                      })
                    }
                    className="rounded border border-gebeta-border px-2 py-0.5 text-gray-200"
                  >
                    {c.moderation_status === "suspended" ? "Activate" : "Suspend"}
                  </button>
                </div>
              </div>
            ))}
            {tournaments.slice(0, 6).map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-lg border border-gebeta-border bg-gebeta-black p-2.5"
              >
                <span className="text-white">{t.title}</span>
                <div className="flex items-center gap-2">
                  <StatusBadge status={t.status} />
                  <button
                    type="button"
                    onClick={() =>
                      moderate({
                        entity: "tournament",
                        id: t.id,
                        status: "cancelled",
                      })
                    }
                    className="rounded border border-red-500/40 px-2 py-0.5 text-red-300"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <form
          onSubmit={postPlatformAnnouncement}
          className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-3 text-xs"
        >
          <h2 className="font-display text-lg font-bold text-white">
            Platform Announcements
          </h2>
          <input
            required
            value={annTitle}
            onChange={(e) => setAnnTitle(e.target.value)}
            placeholder="Announcement headline"
            className="w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white"
          />
          <textarea
            required
            rows={4}
            value={annBody}
            onChange={(e) => setAnnBody(e.target.value)}
            placeholder="Official GEBETA platform notice..."
            className="w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white"
          />
          {annMsg && <p className="text-gebeta-gold-light">{annMsg}</p>}
          <button
            type="submit"
            className="rounded-lg bg-gebeta-gold px-4 py-2 font-semibold text-gebeta-black"
          >
            Publish Platform Announcement
          </button>
        </form>
      </div>
    </div>
  );
}
