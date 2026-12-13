"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Upload } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EQUIPMENT_TYPES, ETHIOPIAN_CITIES } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import type { Booking, GamingZone } from "@/types/database";

type OwnerBooking = Booking & {
  gaming_zones?: { name: string } | null;
  profiles?: { display_name: string; username: string } | null;
};

export function OwnerDashboardClient({
  userId,
  zones,
  bookings,
}: {
  userId: string;
  zones: GamingZone[];
  bookings: OwnerBooking[];
}) {
  const router = useRouter();

  // New zone form state
  const [showNewZone, setShowNewZone] = useState(zones.length === 0);
  const [name, setName] = useState("");
  const [city, setCity] = useState("Addis Ababa");
  const [subcity, setSubcity] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [pricingSummary, setPricingSummary] = useState("");
  const [hoursWeekday, setHoursWeekday] = useState("09:00 - 22:00");
  const [hoursWeekend, setHoursWeekend] = useState("09:00 - 23:00");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [description, setDescription] = useState("");
  const [zoneErr, setZoneErr] = useState<string | null>(null);
  const [creatingZone, setCreatingZone] = useState(false);

  // Selected zone for adding games / equipment / photos
  const [selectedZoneId, setSelectedZoneId] = useState(zones[0]?.id ?? "");
  const [gameTitle, setGameTitle] = useState("");
  const [gamePlatform, setGamePlatform] = useState("PlayStation 5");
  const [eqType, setEqType] = useState<string>(EQUIPMENT_TYPES[0]);
  const [eqName, setEqName] = useState("");
  const [eqSpecs, setEqSpecs] = useState("");
  const [eqQty, setEqQty] = useState("1");
  const [eqRate, setEqRate] = useState("");
  const [uploadingImg, setUploadingImg] = useState(false);
  const [manageMsg, setManageMsg] = useState<string | null>(null);

  // Announcement state
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [annMsg, setAnnMsg] = useState<string | null>(null);

  // Booking response notes
  const [replyNotes, setReplyNotes] = useState<Record<string, string>>({});

  async function submitZone(e: React.FormEvent) {
    e.preventDefault();
    setCreatingZone(true);
    setZoneErr(null);
    try {
      const res = await fetch("/api/zones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          city,
          subcity_area: subcity,
          address,
          latitude: lat ? Number(lat) : null,
          longitude: lng ? Number(lng) : null,
          contact_phone: phone,
          pricing_summary: pricingSummary,
          operating_hours: {
            weekdays: hoursWeekday,
            weekends: hoursWeekend,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setZoneErr(data.error ?? "Failed to submit gaming zone.");
      } else {
        setShowNewZone(false);
        setName("");
        setAddress("");
        setDescription("");
        router.refresh();
      }
    } finally {
      setCreatingZone(false);
    }
  }

  async function addGame(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedZoneId) return;
    setManageMsg(null);
    const res = await fetch(`/api/zones/${selectedZoneId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_game",
        game_title: gameTitle,
        platform: gamePlatform,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setGameTitle("");
      setManageMsg("Game added to zone.");
      router.refresh();
    } else {
      setManageMsg(data.error ?? "Could not add game.");
    }
  }

  async function addEquipment(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedZoneId) return;
    setManageMsg(null);
    const res = await fetch(`/api/zones/${selectedZoneId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_equipment",
        equipment_type: eqType,
        name: eqName,
        specs: eqSpecs,
        quantity: eqQty ? Number(eqQty) : null,
        hourly_rate_etb: eqRate ? Number(eqRate) : null,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setEqName("");
      setEqSpecs("");
      setManageMsg("Equipment added to zone.");
      router.refresh();
    } else {
      setManageMsg(data.error ?? "Could not add equipment.");
    }
  }

  async function uploadZoneImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !selectedZoneId) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setManageMsg("Only PNG, JPEG, or WebP images are permitted.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setManageMsg("Image must be 5 MB or smaller.");
      return;
    }

    setUploadingImg(true);
    setManageMsg(null);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop() ?? "jpg";
      const filePath = `${userId}/${selectedZoneId}-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("zone-media")
        .upload(filePath, file, { upsert: false });

      if (upErr) {
        setManageMsg(upErr.message);
        return;
      }

      const { data: pub } = supabase.storage.from("zone-media").getPublicUrl(filePath);
      const res = await fetch(`/api/zones/${selectedZoneId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_image",
          image_url: pub.publicUrl,
        }),
      });
      if (res.ok) {
        setManageMsg("Photo uploaded and attached to your gaming zone.");
        router.refresh();
      }
    } finally {
      setUploadingImg(false);
    }
  }

  async function handleBookingDecision(
    bookingId: string,
    status: "accepted" | "rejected" | "completed"
  ) {
    const res = await fetch(`/api/bookings/${bookingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        owner_response: replyNotes[bookingId] ?? "",
      }),
    });
    if (res.ok) {
      router.refresh();
    }
  }

  async function publishAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedZoneId) return;
    setAnnMsg(null);
    const res = await fetch("/api/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scope: "zone",
        scope_id: selectedZoneId,
        title: annTitle,
        body: annBody,
      }),
    });
    if (res.ok) {
      setAnnTitle("");
      setAnnBody("");
      setAnnMsg("Announcement published.");
      router.refresh();
    } else {
      const d = await res.json();
      setAnnMsg(d.error ?? "Failed to post announcement.");
    }
  }

  return (
    <div className="space-y-8">
      {/* My Facilities */}
      <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-white">
            My Gaming Zones ({zones.length})
          </h2>
          <button
            type="button"
            onClick={() => setShowNewZone((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gebeta-gold px-4 py-2 text-xs font-semibold text-gebeta-black hover:bg-gebeta-gold-light"
          >
            <Plus className="h-4 w-4" />
            <span>Submit New Facility</span>
          </button>
        </div>

        {zones.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            {zones.map((z) => (
              <div
                key={z.id}
                className="rounded-lg border border-gebeta-border bg-gebeta-black p-4 text-xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-white">{z.name}</span>
                  <StatusBadge status={z.verification_status} />
                </div>
                <p className="text-gebeta-muted">
                  {z.address}, {z.city}
                </p>
                {z.rejection_reason && (
                  <p className="text-red-300">Admin note: {z.rejection_reason}</p>
                )}
              </div>
            ))}
          </div>
        )}

        {showNewZone && (
          <form
            onSubmit={submitZone}
            className="rounded-xl border border-gebeta-border bg-gebeta-black p-5 space-y-3.5 text-xs"
          >
            <h3 className="font-display text-base font-bold text-white">
              Submit Gaming Zone for Verification
            </h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Facility / Business name"
                className="rounded-lg border border-gebeta-border bg-gebeta-charcoal px-3 py-2 text-sm text-white"
              />
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="rounded-lg border border-gebeta-border bg-gebeta-charcoal px-3 py-2 text-sm text-white"
              >
                {ETHIOPIAN_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                value={subcity}
                onChange={(e) => setSubcity(e.target.value)}
                placeholder="Sub-city / Area (e.g. Bole)"
                className="rounded-lg border border-gebeta-border bg-gebeta-charcoal px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Full street address or landmark"
                className="rounded-lg border border-gebeta-border bg-gebeta-charcoal px-3 py-2 text-sm text-white"
              />
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Contact phone (+251...)"
                className="rounded-lg border border-gebeta-border bg-gebeta-charcoal px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              <input
                value={hoursWeekday}
                onChange={(e) => setHoursWeekday(e.target.value)}
                placeholder="Weekday hours"
                className="rounded-lg border border-gebeta-border bg-gebeta-charcoal px-3 py-2 text-sm text-white"
              />
              <input
                value={hoursWeekend}
                onChange={(e) => setHoursWeekend(e.target.value)}
                placeholder="Weekend hours"
                className="rounded-lg border border-gebeta-border bg-gebeta-charcoal px-3 py-2 text-sm text-white"
              />
              <input
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                placeholder="Latitude (optional, e.g. 9.005)"
                className="rounded-lg border border-gebeta-border bg-gebeta-charcoal px-3 py-2 text-sm text-white"
              />
              <input
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                placeholder="Longitude (optional, e.g. 38.76)"
                className="rounded-lg border border-gebeta-border bg-gebeta-charcoal px-3 py-2 text-sm text-white"
              />
            </div>
            <input
              value={pricingSummary}
              onChange={(e) => setPricingSummary(e.target.value)}
              placeholder="Pricing summary (optional, e.g. 150 ETB/hr PC, 200 ETB/hr PS5)"
              className="w-full rounded-lg border border-gebeta-border bg-gebeta-charcoal px-3 py-2 text-sm text-white"
            />
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your facility, atmosphere, internet speed, seating..."
              className="w-full rounded-lg border border-gebeta-border bg-gebeta-charcoal px-3 py-2 text-sm text-white"
            />
            {zoneErr && <p className="text-red-400">{zoneErr}</p>}
            <button
              type="submit"
              disabled={creatingZone}
              className="rounded-lg bg-gebeta-gold px-5 py-2 font-semibold text-gebeta-black"
            >
              {creatingZone ? "Submitting..." : "Submit for Admin Review"}
            </button>
          </form>
        )}
      </section>

      {/* Incoming Booking Requests */}
      <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-white">
          Incoming Booking Requests ({bookings.length})
        </h2>
        {bookings.length > 0 ? (
          <div className="space-y-3">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="rounded-lg border border-gebeta-border bg-gebeta-black p-4 text-xs space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-sm text-white">
                      {b.profiles?.display_name ?? "Gamer"} (@{b.profiles?.username ?? "user"})
                    </span>
                    <span className="ml-2 text-gebeta-gold">
                      • {b.gaming_zones?.name}
                    </span>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
                <div className="text-gray-300">
                  Date: <strong>{b.preferred_date}</strong> at <strong>{b.preferred_time}</strong> •{" "}
                  {b.duration_hours} hr(s) • {b.player_count} player(s) • Phone:{" "}
                  <span className="text-gebeta-gold-light">{b.contact_phone}</span>
                </div>
                {b.requested_equipment && (
                  <div className="text-gebeta-muted">Requested: {b.requested_equipment}</div>
                )}
                {b.notes && <div className="text-gebeta-muted">Note: {b.notes}</div>}

                {b.status === "pending" && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      value={replyNotes[b.id] ?? ""}
                      onChange={(e) =>
                        setReplyNotes((prev) => ({ ...prev, [b.id]: e.target.value }))
                      }
                      placeholder="Optional reply to gamer..."
                      className="flex-1 min-w-[180px] rounded border border-gebeta-border bg-gebeta-charcoal px-2.5 py-1.5 text-white"
                    />
                    <button
                      type="button"
                      onClick={() => handleBookingDecision(b.id, "accepted")}
                      className="rounded bg-ethiopia-green px-3 py-1.5 font-semibold text-white hover:opacity-90"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBookingDecision(b.id, "rejected")}
                      className="rounded bg-ethiopia-red px-3 py-1.5 font-semibold text-white hover:opacity-90"
                    >
                      Reject
                    </button>
                  </div>
                )}

                {b.status === "accepted" && (
                  <button
                    type="button"
                    onClick={() => handleBookingDecision(b.id, "completed")}
                    className="rounded border border-gebeta-gold/50 px-3 py-1 text-gebeta-gold-light"
                  >
                    Mark Completed
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gebeta-muted">No booking requests received yet.</p>
        )}
      </section>

      {/* Manage Games, Equipment, Photos & Announcements */}
      {zones.length > 0 && (
        <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-white">
              Manage Facility Catalog &amp; Media
            </h2>
            <select
              value={selectedZoneId}
              onChange={(e) => setSelectedZoneId(e.target.value)}
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-xs text-white"
            >
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          </div>

          {manageMsg && (
            <p className="rounded-lg bg-gebeta-black p-2.5 text-xs text-gebeta-gold-light">
              {manageMsg}
            </p>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            <form onSubmit={addGame} className="space-y-3 text-xs rounded-lg border border-gebeta-border bg-gebeta-black p-4">
              <h3 className="font-semibold text-white">Add Available Game</h3>
              <input
                required
                value={gameTitle}
                onChange={(e) => setGameTitle(e.target.value)}
                placeholder="Game title (e.g. EA Sports FC 25)"
                className="w-full rounded border border-gebeta-border bg-gebeta-charcoal px-3 py-2 text-white"
              />
              <input
                required
                value={gamePlatform}
                onChange={(e) => setGamePlatform(e.target.value)}
                placeholder="Platform (e.g. PS5, PC)"
                className="w-full rounded border border-gebeta-border bg-gebeta-charcoal px-3 py-2 text-white"
              />
              <button
                type="submit"
                className="rounded bg-gebeta-gold px-3.5 py-1.5 font-semibold text-gebeta-black"
              >
                Add Game
              </button>
            </form>

            <form onSubmit={addEquipment} className="space-y-3 text-xs rounded-lg border border-gebeta-border bg-gebeta-black p-4">
              <h3 className="font-semibold text-white">Add Hardware / Equipment</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                <select
                  value={eqType}
                  onChange={(e) => setEqType(e.target.value)}
                  className="rounded border border-gebeta-border bg-gebeta-charcoal px-2.5 py-2 text-white"
                >
                  {EQUIPMENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <input
                  required
                  value={eqName}
                  onChange={(e) => setEqName(e.target.value)}
                  placeholder="Station name (e.g. RTX 4060 Rig)"
                  className="rounded border border-gebeta-border bg-gebeta-charcoal px-2.5 py-2 text-white"
                />
              </div>
              <input
                value={eqSpecs}
                onChange={(e) => setEqSpecs(e.target.value)}
                placeholder="Specs (RAM, GPU, monitor Hz)"
                className="w-full rounded border border-gebeta-border bg-gebeta-charcoal px-2.5 py-2 text-white"
              />
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="number"
                  min={0}
                  value={eqQty}
                  onChange={(e) => setEqQty(e.target.value)}
                  placeholder="Quantity"
                  className="rounded border border-gebeta-border bg-gebeta-charcoal px-2.5 py-2 text-white"
                />
                <input
                  type="number"
                  min={0}
                  value={eqRate}
                  onChange={(e) => setEqRate(e.target.value)}
                  placeholder="Rate (ETB/hr)"
                  className="rounded border border-gebeta-border bg-gebeta-charcoal px-2.5 py-2 text-white"
                />
              </div>
              <button
                type="submit"
                className="rounded bg-gebeta-gold px-3.5 py-1.5 font-semibold text-gebeta-black"
              >
                Add Equipment
              </button>
            </form>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-lg border border-gebeta-border bg-gebeta-black p-4 text-xs space-y-2">
              <h3 className="font-semibold text-white">Upload Facility Photo</h3>
              <p className="text-gebeta-muted">PNG, JPEG, or WebP up to 5 MB.</p>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gebeta-gold/50 px-3.5 py-2 text-gebeta-gold-light hover:bg-gebeta-charcoal">
                <Upload className="h-4 w-4" />
                <span>{uploadingImg ? "Uploading..." : "Choose Image"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={uploadZoneImage}
                  disabled={uploadingImg}
                  className="hidden"
                />
              </label>
            </div>

            <form onSubmit={publishAnnouncement} className="rounded-lg border border-gebeta-border bg-gebeta-black p-4 text-xs space-y-2.5">
              <h3 className="font-semibold text-white">Post Facility Announcement</h3>
              <input
                required
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="Announcement title"
                className="w-full rounded border border-gebeta-border bg-gebeta-charcoal px-3 py-1.5 text-white"
              />
              <textarea
                required
                rows={2}
                value={annBody}
                onChange={(e) => setAnnBody(e.target.value)}
                placeholder="Share updates, local nights, or maintenance hours..."
                className="w-full rounded border border-gebeta-border bg-gebeta-charcoal px-3 py-1.5 text-white"
              />
              {annMsg && <p className="text-gebeta-gold-light">{annMsg}</p>}
              <button
                type="submit"
                className="rounded bg-gebeta-gold px-3.5 py-1.5 font-semibold text-gebeta-black"
              >
                Publish
              </button>
            </form>
          </div>
        </section>
      )}
    </div>
  );
}
