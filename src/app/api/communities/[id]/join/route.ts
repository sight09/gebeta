import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { getDemoApiProfile } from "@/lib/demo/auth";
import { readDemoStore, writeDemoStore } from "@/lib/demo/store";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Please log in to join communities." }, { status: 401 });
    const store = readDemoStore();
    const exists = store.communityMembers.find(
      (m) => m.community_id === id && m.profile_id === profile.id
    );
    if (!exists) {
      store.communityMembers.push({ community_id: id, profile_id: profile.id, role: "member" });
      writeDemoStore(store);
    }
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in to join communities." }, { status: 401 });

  const { error } = await supabase.from("community_members").insert({
    community_id: id,
    profile_id: user.id,
    role: "member",
  });

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "You are already a member." }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const store = readDemoStore();
    store.communityMembers = store.communityMembers.filter(
      (m) => !(m.community_id === id && m.profile_id === profile.id)
    );
    writeDemoStore(store);
    return NextResponse.json({ ok: true });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { error } = await supabase
    .from("community_members")
    .delete()
    .eq("community_id", id)
    .eq("profile_id", user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
