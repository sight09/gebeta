import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { z } from "zod";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { getDemoApiProfile } from "@/lib/demo/auth";
import { readDemoStore, writeDemoStore } from "@/lib/demo/store";

const schema = z.object({
  following_id: z.string().uuid(),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid profile ID" }, { status: 400 });

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Please log in to connect." }, { status: 401 });
    if (parsed.data.following_id === profile.id) {
      return NextResponse.json({ error: "Cannot connect with yourself." }, { status: 400 });
    }
    const store = readDemoStore();
    if (!store.connections.some((c) => c.follower_id === profile.id && c.following_id === parsed.data.following_id)) {
      store.connections.push({ follower_id: profile.id, following_id: parsed.data.following_id });
      writeDemoStore(store);
    }
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in to connect." }, { status: 401 });

  if (parsed.data.following_id === user.id) {
    return NextResponse.json({ error: "Cannot connect with yourself." }, { status: 400 });
  }

  const { error } = await supabase.from("gamer_connections").insert({
    follower_id: user.id,
    following_id: parsed.data.following_id,
  });

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "Already connected." }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}

export async function DELETE(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid profile ID" }, { status: 400 });

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const store = readDemoStore();
    store.connections = store.connections.filter(
      (c) => !(c.follower_id === profile.id && c.following_id === parsed.data.following_id)
    );
    writeDemoStore(store);
    return NextResponse.json({ ok: true });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { error } = await supabase
    .from("gamer_connections")
    .delete()
    .eq("follower_id", user.id)
    .eq("following_id", parsed.data.following_id);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
