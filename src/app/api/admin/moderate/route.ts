import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { z } from "zod";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { getDemoApiProfile } from "@/lib/demo/auth";
import { newDemoUuid, readDemoStore, writeDemoStore } from "@/lib/demo/store";

const adminActionSchema = z.discriminatedUnion("entity", [
  z.object({
    entity: z.literal("gaming_zone"),
    id: z.string().uuid(),
    verification_status: z.enum(["verified", "rejected", "suspended", "pending"]),
    pricing_verified: z.boolean().optional(),
    rejection_reason: z.string().trim().max(400).optional(),
  }),
  z.object({
    entity: z.literal("organization"),
    id: z.string().uuid(),
    verification_status: z.enum(["verified", "rejected", "suspended", "pending"]),
  }),
  z.object({
    entity: z.literal("game"),
    id: z.string().uuid(),
    approval_status: z.enum(["verified", "rejected", "suspended", "pending"]),
  }),
  z.object({
    entity: z.literal("community"),
    id: z.string().uuid(),
    moderation_status: z.enum(["active", "flagged", "suspended"]),
  }),
  z.object({
    entity: z.literal("tournament"),
    id: z.string().uuid(),
    status: z.enum([
      "draft",
      "published",
      "registration_open",
      "registration_closed",
      "ongoing",
      "completed",
      "cancelled",
    ]),
  }),
  z.object({
    entity: z.literal("profile"),
    id: z.string().uuid(),
    role: z.enum(["gamer", "zone_owner", "org_rep", "tournament_organizer", "admin"]).optional(),
    is_suspended: z.boolean().optional(),
    suspended_reason: z.string().trim().max(300).optional(),
  }),
  z.object({
    entity: z.literal("report"),
    id: z.string().uuid(),
    status: z.enum(["open", "in_review", "resolved", "dismissed"]),
    resolution_notes: z.string().trim().max(500).optional(),
  }),
]);

export async function PATCH(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = adminActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid moderation payload" },
      { status: 400 }
    );
  }

  const payload = parsed.data;

  if (isDemoModeEnabled()) {
    const admin = await getDemoApiProfile();
    if (!admin || admin.role !== "admin" || admin.is_suspended) {
      return NextResponse.json({ error: "Administrator authorization required." }, { status: 403 });
    }
    const store = readDemoStore();
    const now = new Date().toISOString();

    if (payload.entity === "gaming_zone") {
      const idx = store.zones.findIndex((z) => z.id === payload.id);
      if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
      store.zones[idx] = {
        ...store.zones[idx],
        verification_status: payload.verification_status,
        verified_by: admin.id,
        verified_at: payload.verification_status === "verified" ? now : null,
        pricing_verified: payload.pricing_verified ?? store.zones[idx].pricing_verified,
        rejection_reason: payload.rejection_reason ?? null,
        updated_at: now,
      };
      store.notifications.unshift({
        id: newDemoUuid(),
        user_id: store.zones[idx].owner_id,
        type: "zone_moderation",
        title: `Gaming Zone ${payload.verification_status}`,
        message: `Your facility "${store.zones[idx].name}" status is now ${payload.verification_status}.`,
        link_url: "/dashboard/owner",
        is_read: false,
        metadata: {},
        created_at: now,
      });
      writeDemoStore(store);
      return NextResponse.json({ data: store.zones[idx] });
    }

    if (payload.entity === "organization") {
      const idx = store.organizations.findIndex((o) => o.id === payload.id);
      if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
      store.organizations[idx] = {
        ...store.organizations[idx],
        verification_status: payload.verification_status,
        verified_by: admin.id,
        verified_at: payload.verification_status === "verified" ? now : null,
        updated_at: now,
      };
      writeDemoStore(store);
      return NextResponse.json({ data: store.organizations[idx] });
    }

    if (payload.entity === "game") {
      const idx = store.games.findIndex((g) => g.id === payload.id);
      if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
      store.games[idx] = {
        ...store.games[idx],
        approval_status: payload.approval_status,
        reviewed_by: admin.id,
        reviewed_at: now,
        updated_at: now,
      };
      writeDemoStore(store);
      return NextResponse.json({ data: store.games[idx] });
    }

    if (payload.entity === "community") {
      const idx = store.communities.findIndex((c) => c.id === payload.id);
      if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
      store.communities[idx].moderation_status = payload.moderation_status;
      writeDemoStore(store);
      return NextResponse.json({ data: store.communities[idx] });
    }

    if (payload.entity === "tournament") {
      const idx = store.tournaments.findIndex((t) => t.id === payload.id);
      if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
      store.tournaments[idx].status = payload.status;
      writeDemoStore(store);
      return NextResponse.json({ data: store.tournaments[idx] });
    }

    if (payload.entity === "profile") {
      const idx = store.profiles.findIndex((p) => p.id === payload.id);
      if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
      if (payload.role !== undefined) store.profiles[idx].role = payload.role;
      if (payload.is_suspended !== undefined) store.profiles[idx].is_suspended = payload.is_suspended;
      if (payload.suspended_reason !== undefined) store.profiles[idx].suspended_reason = payload.suspended_reason;
      writeDemoStore(store);
      return NextResponse.json({ data: store.profiles[idx] });
    }

    if (payload.entity === "report") {
      const idx = store.reports.findIndex((r) => r.id === payload.id);
      if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
      store.reports[idx].status = payload.status;
      store.reports[idx].reviewed_by = admin.id;
      store.reports[idx].resolution_notes = payload.resolution_notes ?? null;
      writeDemoStore(store);
      return NextResponse.json({ data: store.reports[idx] });
    }
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: adminProfile } = await supabase
    .from("profiles")
    .select("role, is_suspended")
    .eq("id", user.id)
    .single();

  if (!adminProfile || adminProfile.role !== "admin" || adminProfile.is_suspended) {
    return NextResponse.json({ error: "Administrator authorization required." }, { status: 403 });
  }

  if (payload.entity === "gaming_zone") {
    const updateData: Record<string, unknown> = {
      verification_status: payload.verification_status,
      verified_by: user.id,
      verified_at: payload.verification_status === "verified" ? new Date().toISOString() : null,
      rejection_reason: payload.rejection_reason ?? null,
    };
    if (payload.pricing_verified !== undefined) {
      updateData.pricing_verified = payload.pricing_verified;
    }
    const { data, error } = await supabase
      .from("gaming_zones")
      .update(updateData)
      .eq("id", payload.id)
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    await supabase.from("notifications").insert({
      user_id: data.owner_id,
      type: "zone_moderation",
      title: `Gaming Zone ${payload.verification_status}`,
      message: `Your facility "${data.name}" status is now ${payload.verification_status}.`,
      link_url: "/dashboard/owner",
    });

    return NextResponse.json({ data });
  }

  if (payload.entity === "organization") {
    const { data, error } = await supabase
      .from("organizations")
      .update({
        verification_status: payload.verification_status,
        verified_by: user.id,
        verified_at: payload.verification_status === "verified" ? new Date().toISOString() : null,
      })
      .eq("id", payload.id)
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ data });
  }

  if (payload.entity === "game") {
    const { data, error } = await supabase
      .from("games")
      .update({
        approval_status: payload.approval_status,
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", payload.id)
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ data });
  }

  if (payload.entity === "community") {
    const { data, error } = await supabase
      .from("communities")
      .update({ moderation_status: payload.moderation_status })
      .eq("id", payload.id)
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ data });
  }

  if (payload.entity === "tournament") {
    const { data, error } = await supabase
      .from("tournaments")
      .update({ status: payload.status })
      .eq("id", payload.id)
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ data });
  }

  if (payload.entity === "profile") {
    const updateData: Record<string, unknown> = {};
    if (payload.role !== undefined) updateData.role = payload.role;
    if (payload.is_suspended !== undefined) updateData.is_suspended = payload.is_suspended;
    if (payload.suspended_reason !== undefined) updateData.suspended_reason = payload.suspended_reason;
    const { data, error } = await supabase
      .from("profiles")
      .update(updateData)
      .eq("id", payload.id)
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ data });
  }

  if (payload.entity === "report") {
    const { data, error } = await supabase
      .from("reports")
      .update({
        status: payload.status,
        reviewed_by: user.id,
        resolution_notes: payload.resolution_notes ?? null,
      })
      .eq("id", payload.id)
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ data });
  }

  return NextResponse.json({ error: "Unhandled entity" }, { status: 400 });
}
