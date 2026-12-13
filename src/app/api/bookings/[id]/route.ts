import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { bookingDecisionSchema } from "@/lib/validation/schemas";
import { canTransitionBookingStatus } from "@/lib/auth/roles";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { getDemoApiProfile } from "@/lib/demo/auth";
import { newDemoUuid, readDemoStore, writeDemoStore } from "@/lib/demo/store";
import type { BookingStatus } from "@/types/database";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = bookingDecisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid booking update" },
      { status: 400 }
    );
  }

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const store = readDemoStore();
    const idx = store.bookings.findIndex((b) => b.id === id);
    if (idx === -1) return NextResponse.json({ error: "Booking not found" }, { status: 404 });

    const booking = store.bookings[idx];
    const zone = store.zones.find((z) => z.id === booking.zone_id);

    let actor: "admin" | "owner" | "gamer" | null = null;
    if (profile.role === "admin") actor = "admin";
    else if (zone?.owner_id === profile.id) actor = "owner";
    else if (booking.gamer_id === profile.id) actor = "gamer";

    if (!actor) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const nextStatus = parsed.data.status as BookingStatus;
    if (!canTransitionBookingStatus(booking.status, nextStatus, actor)) {
      return NextResponse.json(
        { error: `Transition from ${booking.status} to ${nextStatus} is not permitted for ${actor}.` },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    store.bookings[idx] = {
      ...booking,
      status: nextStatus,
      owner_response:
        actor === "owner" || actor === "admin"
          ? parsed.data.owner_response ?? booking.owner_response
          : booking.owner_response,
      responded_by: actor === "owner" || actor === "admin" ? profile.id : booking.responded_by,
      responded_at: actor === "owner" || actor === "admin" ? now : booking.responded_at,
      updated_at: now,
    };

    if (nextStatus === "accepted" || nextStatus === "rejected" || nextStatus === "completed") {
      store.notifications.unshift({
        id: newDemoUuid(),
        user_id: booking.gamer_id,
        type: `booking_${nextStatus}`,
        title: `Booking ${nextStatus}`,
        message: `Your booking for ${zone?.name ?? "gaming zone"} was ${nextStatus}.`,
        link_url: "/dashboard/gamer",
        is_read: false,
        metadata: { booking_id: booking.id },
        created_at: now,
      });
    }

    writeDemoStore(store);
    return NextResponse.json({ booking: store.bookings[idx] });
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

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const { data: booking } = await supabase
    .from("bookings")
    .select("*, gaming_zones(owner_id)")
    .eq("id", id)
    .single();

  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  const zoneOwnerId = (booking.gaming_zones as { owner_id?: string } | null)?.owner_id;
  let actor: "admin" | "owner" | "gamer" | null = null;
  if (profile?.role === "admin") actor = "admin";
  else if (zoneOwnerId === user.id) actor = "owner";
  else if (booking.gamer_id === user.id) actor = "gamer";

  if (!actor) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const currentStatus = booking.status as BookingStatus;
  const nextStatus = parsed.data.status as BookingStatus;

  if (!canTransitionBookingStatus(currentStatus, nextStatus, actor)) {
    return NextResponse.json(
      { error: `Transition from ${currentStatus} to ${nextStatus} is not permitted for ${actor}.` },
      { status: 400 }
    );
  }

  const updatePayload: Record<string, unknown> = {
    status: nextStatus,
  };

  if (actor === "owner" || actor === "admin") {
    updatePayload.owner_response = parsed.data.owner_response ?? booking.owner_response;
    updatePayload.responded_by = user.id;
    updatePayload.responded_at = new Date().toISOString();
  }

  const { data: updated, error } = await supabase
    .from("bookings")
    .update(updatePayload)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ booking: updated });
}
