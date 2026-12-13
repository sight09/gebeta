import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { z } from "zod";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { getDemoApiProfile } from "@/lib/demo/auth";
import { newDemoUuid, readDemoStore, writeDemoStore } from "@/lib/demo/store";

const teamSchema = z.object({
  name: z.string().trim().min(2).max(80),
  tag: z.string().trim().min(2).max(8).toUpperCase(),
  game_title: z.string().trim().min(2).max(80),
  organization_id: z.string().uuid().nullable().optional(),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = teamSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid team data" },
      { status: 400 }
    );
  }

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const store = readDemoStore();
    const now = new Date().toISOString();
    const team = {
      id: newDemoUuid(),
      organization_id: parsed.data.organization_id ?? null,
      captain_id: profile.id,
      name: parsed.data.name,
      tag: parsed.data.tag,
      game_title: parsed.data.game_title,
      logo_url: null,
      created_at: now,
      updated_at: now,
    };
    store.teams.unshift(team);
    writeDemoStore(store);
    return NextResponse.json({ team }, { status: 201 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("teams")
    .insert({
      captain_id: user.id,
      name: parsed.data.name,
      tag: parsed.data.tag,
      game_title: parsed.data.game_title,
      organization_id: parsed.data.organization_id ?? null,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await supabase.from("team_members").insert({
    team_id: data.id,
    profile_id: user.id,
    in_game_role: "Captain",
  });

  return NextResponse.json({ team: data }, { status: 201 });
}
