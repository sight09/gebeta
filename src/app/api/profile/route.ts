import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { profileUpdateSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/rate-limit";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { getDemoApiProfile } from "@/lib/demo/auth";
import { readDemoStore, writeDemoStore } from "@/lib/demo/store";

export async function PATCH(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid profile data" },
      { status: 400 }
    );
  }

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const store = readDemoStore();
    const idx = store.profiles.findIndex((p) => p.id === profile.id);
    if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
    store.profiles[idx] = {
      ...store.profiles[idx],
      display_name: parsed.data.display_name,
      bio: parsed.data.bio ?? null,
      city: parsed.data.city ?? null,
      favorite_games: parsed.data.favorite_games,
      gaming_interests: parsed.data.gaming_interests,
      hide_contact_info: parsed.data.is_minor ? true : parsed.data.hide_contact_info,
      is_minor: parsed.data.is_minor,
      updated_at: new Date().toISOString(),
    };
    writeDemoStore(store);
    return NextResponse.json({ profile: store.profiles[idx] });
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

  const rl = checkRateLimit(`profile:${user.id}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({
      display_name: parsed.data.display_name,
      bio: parsed.data.bio ?? null,
      city: parsed.data.city ?? null,
      favorite_games: parsed.data.favorite_games,
      gaming_interests: parsed.data.gaming_interests,
      hide_contact_info: parsed.data.is_minor ? true : parsed.data.hide_contact_info,
      is_minor: parsed.data.is_minor,
    })
    .eq("id", user.id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ profile: data });
}
