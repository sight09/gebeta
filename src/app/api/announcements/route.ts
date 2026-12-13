import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { announcementSchema } from "@/lib/validation/schemas";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { getDemoApiProfile } from "@/lib/demo/auth";
import { newDemoUuid, readDemoStore, writeDemoStore } from "@/lib/demo/store";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = announcementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid announcement" },
      { status: 400 }
    );
  }

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (parsed.data.scope === "platform" && profile.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const store = readDemoStore();
    const now = new Date().toISOString();
    const ann = {
      id: newDemoUuid(),
      author_id: profile.id,
      scope: parsed.data.scope,
      scope_id: parsed.data.scope_id ?? null,
      title: parsed.data.title,
      body: parsed.data.body,
      is_pinned: profile.role === "admin" ? parsed.data.is_pinned : false,
      published_at: now,
      created_at: now,
    };
    store.announcements.unshift(ann);
    writeDemoStore(store);
    return NextResponse.json({ announcement: ann }, { status: 201 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_suspended")
    .eq("id", user.id)
    .single();

  if (!profile || profile.is_suspended) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (parsed.data.scope === "platform" && profile.role !== "admin") {
    return NextResponse.json(
      { error: "Only administrators can publish platform-wide announcements." },
      { status: 403 }
    );
  }

  if (
    parsed.data.scope !== "platform" &&
    !["zone_owner", "org_rep", "tournament_organizer", "admin"].includes(profile.role)
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data, error } = await supabase
    .from("announcements")
    .insert({
      author_id: user.id,
      scope: parsed.data.scope,
      scope_id: parsed.data.scope_id ?? null,
      title: parsed.data.title,
      body: parsed.data.body,
      is_pinned: profile.role === "admin" ? parsed.data.is_pinned : false,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ announcement: data }, { status: 201 });
}
