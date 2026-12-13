import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { gamingZoneSchema } from "@/lib/validation/schemas";
import { uniqueSlug } from "@/lib/utils";
import { checkRateLimit } from "@/lib/rate-limit";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { getDemoApiProfile } from "@/lib/demo/auth";
import { newDemoUuid, readDemoStore, writeDemoStore } from "@/lib/demo/store";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim().toLowerCase();
  const city = searchParams.get("city")?.trim().toLowerCase();

  if (isDemoModeEnabled()) {
    const store = readDemoStore();
    let zones = store.zones.filter(
      (z) => z.verification_status === "verified" && z.is_active
    );
    if (city) zones = zones.filter((z) => z.city.toLowerCase().includes(city));
    if (q) {
      zones = zones.filter(
        (z) =>
          z.name.toLowerCase().includes(q) ||
          z.description.toLowerCase().includes(q) ||
          z.address.toLowerCase().includes(q)
      );
    }
    return NextResponse.json({ zones, total: zones.length, page: 1 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ zones: [] });
  }

  const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
  const pageSize = 12;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("gaming_zones")
    .select("*, gaming_zone_games(*), gaming_zone_equipment(*), gaming_zone_images(*)", {
      count: "exact",
    })
    .eq("verification_status", "verified")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (city) {
    query = query.ilike("city", `%${city}%`);
  }
  if (q) {
    query = query.or(`name.ilike.%${q}%,description.ilike.%${q}%,address.ilike.%${q}%`);
  }

  const { data, count, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ zones: data ?? [], total: count ?? 0, page });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = gamingZoneSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid gaming zone data" },
      { status: 400 }
    );
  }

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!["zone_owner", "admin"].includes(profile.role)) {
      return NextResponse.json(
        { error: "Only Gaming Zone Owners or Administrators can submit facilities." },
        { status: 403 }
      );
    }
    const store = readDemoStore();
    const now = new Date().toISOString();
    const zone = {
      id: newDemoUuid(),
      owner_id: profile.id,
      slug: uniqueSlug(parsed.data.name),
      name: parsed.data.name,
      description: parsed.data.description,
      city: parsed.data.city,
      subcity_area: parsed.data.subcity_area || null,
      address: parsed.data.address,
      latitude: parsed.data.latitude ?? null,
      longitude: parsed.data.longitude ?? null,
      contact_phone: parsed.data.contact_phone,
      contact_email: parsed.data.contact_email || null,
      website_url: parsed.data.website_url || null,
      operating_hours: parsed.data.operating_hours,
      pricing_summary: parsed.data.pricing_summary || null,
      pricing_verified: false,
      verification_status: "pending" as const,
      verified_by: null,
      verified_at: null,
      rejection_reason: null,
      cover_image_url: null,
      is_active: true,
      created_at: now,
      updated_at: now,
    };
    store.zones.unshift(zone);
    writeDemoStore(store);
    return NextResponse.json({ zone }, { status: 201 });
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

  const rl = checkRateLimit(`zone-create:${user.id}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many submissions" }, { status: 429 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_suspended")
    .eq("id", user.id)
    .single();

  if (!profile || profile.is_suspended || !["zone_owner", "admin"].includes(profile.role)) {
    return NextResponse.json(
      { error: "Only Gaming Zone Owners or Administrators can submit facilities." },
      { status: 403 }
    );
  }

  const { data, error } = await supabase
    .from("gaming_zones")
    .insert({
      owner_id: user.id,
      slug: uniqueSlug(parsed.data.name),
      name: parsed.data.name,
      description: parsed.data.description,
      city: parsed.data.city,
      subcity_area: parsed.data.subcity_area || null,
      address: parsed.data.address,
      latitude: parsed.data.latitude ?? null,
      longitude: parsed.data.longitude ?? null,
      contact_phone: parsed.data.contact_phone,
      contact_email: parsed.data.contact_email || null,
      website_url: parsed.data.website_url || null,
      pricing_summary: parsed.data.pricing_summary || null,
      operating_hours: parsed.data.operating_hours,
      verification_status: "pending",
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ zone: data }, { status: 201 });
}
