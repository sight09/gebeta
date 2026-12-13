import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { getDemoApiProfile } from "@/lib/demo/auth";
import { readDemoStore, writeDemoStore } from "@/lib/demo/store";

export async function GET() {
  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const store = readDemoStore();
    return NextResponse.json({
      notifications: store.notifications.filter((n) => n.user_id === profile.id),
    });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ notifications: [] });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ notifications: data ?? [] });
}

export async function PATCH(req: Request) {
  const body = await req.json().catch(() => ({}));

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const store = readDemoStore();
    store.notifications = store.notifications.map((n) => {
      if (n.user_id !== profile.id) return n;
      if (body?.mark_all || body?.id === n.id) return { ...n, is_read: true };
      return n;
    });
    writeDemoStore(store);
    return NextResponse.json({ ok: true });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (body?.mark_all) {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", user.id)
      .eq("is_read", false);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  if (body?.id) {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", body.id)
      .eq("user_id", user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Provide id or mark_all" }, { status: 400 });
}
