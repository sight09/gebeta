import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { bookingCreateSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/rate-limit";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { getDemoApiProfile } from "@/lib/demo/auth";
import { newDemoUuid, readDemoStore, writeDemoStore } from "@/lib/demo/store";

export async function GET() {
  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const store = readDemoStore();
    const bookings = store.bookings
      .filter((b) => {
        if (profile.role === "admin") return true;
        if (b.gamer_id === profile.id) return true;
        const zone = store.zones.find((z) => z.id === b.zone_id);
        return zone?.owner_id === profile.id;
      })
      .map((b) => {
        const z = store.zones.find((zone) => zone.id === b.zone_id);
        return {
          ...b,
          gaming_zones: z
            ? { id: z.id, name: z.name, slug: z.slug, city: z.city, address: z.address }
            : null,
        };
      });
    return NextResponse.json({ bookings });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured" }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("bookings")
    .select("*, gaming_zones(id, name, slug, city, address)")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ bookings: data ?? [] });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = bookingCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid booking request" },
      { status: 400 }
    );
  }

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) {
      return NextResponse.json(
        { error: "Please sign in with a demo account first." },
        { status: 401 }
      );
    }

    const store = readDemoStore();
    const zone = store.zones.find((z) => z.id === parsed.data.zone_id);
    if (!zone || !zone.is_active || zone.verification_status !== "verified") {
      return NextResponse.json(
        { error: "Bookings can only be submitted to verified, active gaming zones." },
        { status: 400 }
      );
    }
    if (zone.owner_id === profile.id) {
      return NextResponse.json(
        { error: "Facility owners cannot submit booking requests to their own gaming zone." },
        { status: 400 }
      );
    }

    const duplicate = store.bookings.find(
      (b) =>
        b.zone_id === zone.id &&
        b.gamer_id === profile.id &&
        b.preferred_date === parsed.data.preferred_date &&
        b.preferred_time === parsed.data.preferred_time &&
        (b.status === "pending" || b.status === "accepted")
    );
    if (duplicate) {
      return NextResponse.json(
        { error: "You already have an active booking request for this date and time slot." },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const newBooking = {
      id: newDemoUuid(),
      zone_id: parsed.data.zone_id,
      gamer_id: profile.id,
      preferred_date: parsed.data.preferred_date,
      preferred_time: parsed.data.preferred_time,
      duration_hours: parsed.data.duration_hours,
      player_count: parsed.data.player_count,
      requested_equipment: parsed.data.requested_equipment ?? null,
      contact_phone: parsed.data.contact_phone,
      notes: parsed.data.notes ?? null,
      status: "pending" as const,
      owner_response: null,
      responded_by: null,
      responded_at: null,
      created_at: now,
      updated_at: now,
    };

    store.bookings.unshift(newBooking);
    store.notifications.unshift({
      id: newDemoUuid(),
      user_id: zone.owner_id,
      type: "booking_request",
      title: "New Booking Request",
      message: `${profile.display_name} requested ${zone.name} (${newBooking.preferred_date} at ${newBooking.preferred_time}).`,
      link_url: "/dashboard/owner",
      is_read: false,
      metadata: { booking_id: newBooking.id },
      created_at: now,
    });
    writeDemoStore(store);

    return NextResponse.json({ booking: newBooking }, { status: 201 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured" }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in to submit a booking request." }, { status: 401 });
  }

  const rl = checkRateLimit(`booking:${user.id}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded. Try again shortly." }, { status: 429 });
  }

  const { data: zone } = await supabase
    .from("gaming_zones")
    .select("id, owner_id, verification_status, is_active")
    .eq("id", parsed.data.zone_id)
    .single();

  if (!zone || !zone.is_active || zone.verification_status !== "verified") {
    return NextResponse.json(
      { error: "Bookings can only be submitted to verified, active gaming zones." },
      { status: 400 }
    );
  }

  if (zone.owner_id === user.id) {
    return NextResponse.json(
      { error: "Facility owners cannot submit booking requests to their own gaming zone." },
      { status: 400 }
    );
  }

  const { data: existing } = await supabase
    .from("bookings")
    .select("id")
    .eq("zone_id", parsed.data.zone_id)
    .eq("gamer_id", user.id)
    .eq("preferred_date", parsed.data.preferred_date)
    .eq("preferred_time", parsed.data.preferred_time)
    .in("status", ["pending", "accepted"])
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      { error: "You already have an active booking request for this date and time slot." },
      { status: 409 }
    );
  }

  const { data, error } = await supabase
    .from("bookings")
    .insert({
      zone_id: parsed.data.zone_id,
      gamer_id: user.id,
      preferred_date: parsed.data.preferred_date,
      preferred_time: parsed.data.preferred_time,
      duration_hours: parsed.data.duration_hours,
      player_count: parsed.data.player_count,
      requested_equipment: parsed.data.requested_equipment ?? null,
      contact_phone: parsed.data.contact_phone,
      notes: parsed.data.notes ?? null,
      status: "pending",
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ booking: data }, { status: 201 });
}
