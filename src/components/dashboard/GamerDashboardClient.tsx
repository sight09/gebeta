"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ETHIOPIAN_CITIES, POPULAR_GAMES } from "@/lib/utils";
import type { Booking, Profile } from "@/types/database";

type BookingWithZone = Booking & {
  gaming_zones?: { name: string; slug: string; city: string; address: string } | null;
};

export function GamerDashboardClient({
  profile,
  bookings,
}: {
  profile: Profile;
  bookings: BookingWithZone[];
}) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [city, setCity] = useState(profile.city ?? "Addis Ababa");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [favoriteGames, setFavoriteGames] = useState<string[]>(profile.favorite_games ?? []);
  const [interestsText, setInterestsText] = useState((profile.gaming_interests ?? []).join(", "));
  const [hideContact, setHideContact] = useState(profile.hide_contact_info);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  function toggleGame(game: string) {
    setFavoriteGames((prev) =>
      prev.includes(game) ? prev.filter((g) => g !== game) : [...prev, game]
    );
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveMsg(null);
    try {
      const interests = interestsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          display_name: displayName,
          city,
          bio,
          favorite_games: favoriteGames,
          gaming_interests: interests,
          hide_contact_info: hideContact,
          is_minor: profile.is_minor,
        }),
      });
      const data = await res.json();
      if (!res.ok) setSaveMsg(data.error ?? "Failed to update profile.");
      else {
        setSaveMsg("Profile settings saved.");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function cancelBooking(bookingId: string) {
    setCancellingId(bookingId);
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled" }),
      });
      if (res.ok) router.refresh();
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* My Bookings */}
      <section className="lg:col-span-7 rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">
            My Booking Requests
          </h2>
          <Link href="/zones" className="text-xs font-semibold text-gebeta-gold hover:underline">
            Find Gaming Zones &rarr;
          </Link>
        </div>

        {bookings.length > 0 ? (
          <div className="space-y-3">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="rounded-lg border border-gebeta-border bg-gebeta-black p-4 text-xs space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link
                    href={`/zones/${b.gaming_zones?.slug ?? ""}`}
                    className="font-semibold text-sm text-white hover:text-gebeta-gold-light"
                  >
                    {b.gaming_zones?.name ?? "Gaming Zone"}
                  </Link>
                  <StatusBadge status={b.status} />
                </div>
                <div className="text-gebeta-muted">
                  {b.preferred_date} at {b.preferred_time} • {b.duration_hours} hr(s) •{" "}
                  {b.player_count} player(s)
                </div>
                {b.owner_response && (
                  <p className="rounded bg-gebeta-charcoal p-2 text-gray-200">
                    Owner reply: {b.owner_response}
                  </p>
                )}
                {(b.status === "pending" || b.status === "accepted") && (
                  <button
                    type="button"
                    onClick={() => cancelBooking(b.id)}
                    disabled={cancellingId === b.id}
                    className="rounded border border-red-500/40 px-2.5 py-1 text-[11px] text-red-300 hover:bg-red-500/10"
                  >
                    {cancellingId === b.id ? "Cancelling..." : "Cancel Booking"}
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gebeta-muted">
            You have not submitted any booking requests yet.
          </p>
        )}
      </section>

      {/* Profile & Account Settings */}
      <section className="lg:col-span-5 rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-white">
          Profile &amp; Account Settings
        </h2>
        <form onSubmit={saveProfile} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-medium text-gray-300">Display Name</label>
            <input
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-gray-300">City</label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
            >
              {ETHIOPIAN_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium text-gray-300">Bio</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell the community what you play..."
              className="mt-1 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-gray-300 mb-1.5">
              Favorite Games
            </label>
            <div className="flex flex-wrap gap-1.5">
              {POPULAR_GAMES.map((g) => {
                const active = favoriteGames.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleGame(g)}
                    className={`rounded-md border px-2 py-1 text-[11px] ${
                      active
                        ? "border-gebeta-gold bg-gebeta-gold/20 text-gebeta-gold-light"
                        : "border-gebeta-border bg-gebeta-black text-gebeta-muted"
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block font-medium text-gray-300">
              Gaming Interests (comma-separated)
            </label>
            <input
              value={interestsText}
              onChange={(e) => setInterestsText(e.target.value)}
              placeholder="Esports, Fighting Games, Co-op"
              className="mt-1 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-gray-300">
            <input
              type="checkbox"
              checked={profile.is_minor ? true : hideContact}
              disabled={profile.is_minor}
              onChange={(e) => setHideContact(e.target.checked)}
              className="rounded border-gebeta-border bg-gebeta-black text-gebeta-gold"
            />
            <span>
              Hide contact info publicly {profile.is_minor && "(Enforced for under-18 accounts)"}
            </span>
          </label>

          {saveMsg && <p className="text-gebeta-gold-light">{saveMsg}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-gebeta-gold px-4 py-2 text-xs font-semibold text-gebeta-black hover:bg-gebeta-gold-light"
          >
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </form>
      </section>
    </div>
  );
}
