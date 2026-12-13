import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { reportCreateSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/rate-limit";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { getDemoApiProfile } from "@/lib/demo/auth";
import { newDemoUuid, readDemoStore, writeDemoStore } from "@/lib/demo/store";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = reportCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid report payload" },
      { status: 400 }
    );
  }

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Please log in to submit a report." }, { status: 401 });
    const store = readDemoStore();
    const now = new Date().toISOString();
    const report = {
      id: newDemoUuid(),
      reporter_id: profile.id,
      target_type: parsed.data.target_type,
      target_id: parsed.data.target_id,
      reason: parsed.data.reason,
      details: parsed.data.details || null,
      status: "open" as const,
      reviewed_by: null,
      resolution_notes: null,
      created_at: now,
      updated_at: now,
    };
    store.reports.unshift(report);
    writeDemoStore(store);
    return NextResponse.json({ report }, { status: 201 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in to submit a report." }, { status: 401 });
  }

  const rl = checkRateLimit(`report:${user.id}`, 5, 60_000);
  if (!rl.allowed) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });

  const { data, error } = await supabase
    .from("reports")
    .insert({
      reporter_id: user.id,
      target_type: parsed.data.target_type,
      target_id: parsed.data.target_id,
      reason: parsed.data.reason,
      details: parsed.data.details || null,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ report: data }, { status: 201 });
}
