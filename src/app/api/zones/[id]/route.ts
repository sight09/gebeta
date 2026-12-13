import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { z } from "zod";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { getDemoApiProfile } from "@/lib/demo/auth";
import { newDemoUuid, readDemoStore, writeDemoStore } from "@/lib/demo/store";

const addGameSchema = z.object({
  action: z.literal("add_game"),
  game_title: z.string().trim().min(1).max(80),
  platform: z.string().trim().min(1).max(40),
  notes: z.string().trim().max(200).optional(),
});

const addEquipmentSchema = z.object({
  action: z.literal("add_equipment"),
  equipment_type: z.string().trim().min(1).max(50),
  name: z.string().trim().min(1).max(80),
  specs: z.string().trim().max(200).optional(),
  quantity: z.number().int().min(0).max(500).nullable().optional(),
  hourly_rate_etb: z.number().min(0).max(100000).nullable().optional(),
});

const addImageSchema = z.object({
  action: z.literal("add_image"),
  image_url: z.string().url(),
  caption: z.string().trim().max(120).optional(),
});

const updateZoneInfoSchema = z.object({
  action: z.literal("update_info"),
  pricing_summary: z.string().trim().max(400).optional(),
  operating_hours: z.record(z.string().max(60)).optional(),
  description: z.string().trim().min(20).max(2000).optional(),
  cover_image_url: z.string().url().optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const action = body?.action;

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const store = readDemoStore();
    const zone = store.zones.find((z) => z.id === id);
    if (!zone) return NextResponse.json({ error: "Gaming zone not found" }, { status: 404 });
    if (zone.owner_id !== profile.id && profile.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const now = new Date().toISOString();

    if (action === "add_game") {
      const parsed = addGameSchema.safeParse(body);
      if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
      const game = {
        id: newDemoUuid(),
        zone_id: id,
        game_title: parsed.data.game_title,
        platform: parsed.data.platform,
        notes: parsed.data.notes ?? null,
        created_at: now,
      };
      store.zoneGames.push(game);
      writeDemoStore(store);
      return NextResponse.json({ game });
    }

    if (action === "add_equipment") {
      const parsed = addEquipmentSchema.safeParse(body);
      if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
      const equipment = {
        id: newDemoUuid(),
        zone_id: id,
        equipment_type: parsed.data.equipment_type,
        name: parsed.data.name,
        specs: parsed.data.specs ?? null,
        quantity: parsed.data.quantity ?? null,
        hourly_rate_etb: parsed.data.hourly_rate_etb ?? null,
        created_at: now,
      };
      store.zoneEquipment.push(equipment);
      writeDemoStore(store);
      return NextResponse.json({ equipment });
    }

    return NextResponse.json({ error: "Unsupported action in demo mode" }, { status: 400 });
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

  const { data: zone } = await supabase
    .from("gaming_zones")
    .select("id, owner_id")
    .eq("id", id)
    .single();

  if (!zone) {
    return NextResponse.json({ error: "Gaming zone not found" }, { status: 404 });
  }

  if (zone.owner_id !== user.id && profile?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (action === "add_game") {
    const parsed = addGameSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }
    const { data, error } = await supabase
      .from("gaming_zone_games")
      .insert({
        zone_id: id,
        game_title: parsed.data.game_title,
        platform: parsed.data.platform,
        notes: parsed.data.notes ?? null,
      })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ game: data });
  }

  if (action === "add_equipment") {
    const parsed = addEquipmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }
    const { data, error } = await supabase
      .from("gaming_zone_equipment")
      .insert({
        zone_id: id,
        equipment_type: parsed.data.equipment_type,
        name: parsed.data.name,
        specs: parsed.data.specs ?? null,
        quantity: parsed.data.quantity ?? null,
        hourly_rate_etb: parsed.data.hourly_rate_etb ?? null,
      })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ equipment: data });
  }

  if (action === "add_image") {
    const parsed = addImageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }
    const { data, error } = await supabase
      .from("gaming_zone_images")
      .insert({
        zone_id: id,
        image_url: parsed.data.image_url,
        caption: parsed.data.caption ?? null,
      })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ image: data });
  }

  if (action === "update_info") {
    const parsed = updateZoneInfoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }
    const updateData: Record<string, unknown> = {};
    if (parsed.data.pricing_summary !== undefined) updateData.pricing_summary = parsed.data.pricing_summary;
    if (parsed.data.operating_hours !== undefined) updateData.operating_hours = parsed.data.operating_hours;
    if (parsed.data.description !== undefined) updateData.description = parsed.data.description;
    if (parsed.data.cover_image_url !== undefined) updateData.cover_image_url = parsed.data.cover_image_url;

    const { data, error } = await supabase
      .from("gaming_zones")
      .update(updateData)
      .eq("id", id)
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ zone: data });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
