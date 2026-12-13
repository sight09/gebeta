import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { gameSubmissionSchema } from "@/lib/validation/schemas";
import { uniqueSlug } from "@/lib/utils";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { getDemoApiProfile } from "@/lib/demo/auth";
import { newDemoUuid, readDemoStore, writeDemoStore } from "@/lib/demo/store";

export async function GET() {
  if (isDemoModeEnabled()) {
    const store = readDemoStore();
    const games = store.games
      .filter((g) => g.approval_status === "verified")
      .map((g) => ({
        ...g,
        game_developers: store.developers.find((d) => d.id === g.developer_id) ?? null,
      }));
    return NextResponse.json({ games });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ games: [] });

  const { data, error } = await supabase
    .from("games")
    .select("*, game_developers(*)")
    .eq("approval_status", "verified")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ games: data ?? [] });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = gameSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid game submission" },
      { status: 400 }
    );
  }

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Please log in to submit a game." }, { status: 401 });
    const store = readDemoStore();
    const now = new Date().toISOString();
    let dev = store.developers.find((d) => d.profile_id === profile.id);
    if (!dev) {
      dev = {
        id: newDemoUuid(),
        profile_id: profile.id,
        name: parsed.data.developer_name,
        slug: uniqueSlug(parsed.data.developer_name),
        bio: parsed.data.developer_bio || null,
        city: parsed.data.developer_city || null,
        website_url: parsed.data.developer_website || null,
        contact_email: null,
        logo_url: null,
        is_verified: false,
        created_at: now,
        updated_at: now,
      };
      store.developers.push(dev);
    }
    const game = {
      id: newDemoUuid(),
      developer_id: dev.id,
      submitted_by: profile.id,
      slug: uniqueSlug(parsed.data.title),
      title: parsed.data.title,
      tagline: parsed.data.tagline || null,
      description: parsed.data.description,
      category: parsed.data.category,
      platforms: parsed.data.platforms,
      release_status: parsed.data.release_status,
      cover_image_url: null,
      screenshots: [],
      play_url: parsed.data.play_url || null,
      approval_status: "pending" as const,
      reviewed_by: null,
      reviewed_at: null,
      created_at: now,
      updated_at: now,
    };
    store.games.unshift(game);
    writeDemoStore(store);
    return NextResponse.json({ game }, { status: 201 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in to submit a game." }, { status: 401 });

  let developerId: string | null = null;
  const { data: existingDev } = await supabase
    .from("game_developers")
    .select("id")
    .eq("profile_id", user.id)
    .maybeSingle();

  if (existingDev) {
    developerId = existingDev.id;
  } else {
    const { data: createdDev, error: devErr } = await supabase
      .from("game_developers")
      .insert({
        profile_id: user.id,
        name: parsed.data.developer_name,
        slug: uniqueSlug(parsed.data.developer_name),
        bio: parsed.data.developer_bio || null,
        city: parsed.data.developer_city || null,
        website_url: parsed.data.developer_website || null,
      })
      .select("id")
      .single();

    if (devErr || !createdDev) {
      return NextResponse.json(
        { error: devErr?.message ?? "Could not create developer profile" },
        { status: 400 }
      );
    }
    developerId = createdDev.id;
  }

  const { data, error } = await supabase
    .from("games")
    .insert({
      developer_id: developerId,
      submitted_by: user.id,
      slug: uniqueSlug(parsed.data.title),
      title: parsed.data.title,
      tagline: parsed.data.tagline || null,
      description: parsed.data.description,
      category: parsed.data.category,
      platforms: parsed.data.platforms,
      release_status: parsed.data.release_status,
      play_url: parsed.data.play_url || null,
      approval_status: "pending",
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ game: data }, { status: 201 });
}
