import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { communityCreateSchema } from "@/lib/validation/schemas";
import { uniqueSlug } from "@/lib/utils";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { getDemoApiProfile } from "@/lib/demo/auth";
import { newDemoUuid, readDemoStore, writeDemoStore } from "@/lib/demo/store";

export async function GET() {
  if (isDemoModeEnabled()) {
    const store = readDemoStore();
    return NextResponse.json({
      communities: store.communities.filter(
        (c) => c.moderation_status === "active" && c.is_public
      ),
    });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ communities: [] });

  const { data, error } = await supabase
    .from("communities")
    .select("*")
    .eq("moderation_status", "active")
    .eq("is_public", true)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ communities: data ?? [] });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = communityCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid community data" },
      { status: 400 }
    );
  }

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const store = readDemoStore();
    const now = new Date().toISOString();
    const comm = {
      id: newDemoUuid(),
      creator_id: profile.id,
      organization_id: null,
      slug: uniqueSlug(parsed.data.name),
      name: parsed.data.name,
      description: parsed.data.description,
      focus_game: parsed.data.focus_game || null,
      city: parsed.data.city || null,
      is_public: parsed.data.is_public,
      cover_image_url: null,
      moderation_status: "active" as const,
      created_at: now,
      updated_at: now,
    };
    store.communities.unshift(comm);
    store.communityMembers.push({
      community_id: comm.id,
      profile_id: profile.id,
      role: "admin",
    });
    writeDemoStore(store);
    return NextResponse.json({ community: comm }, { status: 201 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("communities")
    .insert({
      creator_id: user.id,
      slug: uniqueSlug(parsed.data.name),
      name: parsed.data.name,
      description: parsed.data.description,
      focus_game: parsed.data.focus_game || null,
      city: parsed.data.city || null,
      is_public: parsed.data.is_public,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await supabase.from("community_members").insert({
    community_id: data.id,
    profile_id: user.id,
    role: "admin",
  });

  return NextResponse.json({ community: data }, { status: 201 });
}
