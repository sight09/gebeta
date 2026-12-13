import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { getDemoApiProfile } from "@/lib/demo/auth";
import { newDemoUuid, readDemoStore, writeDemoStore } from "@/lib/demo/store";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Please log in to register." }, { status: 401 });
    const store = readDemoStore();
    const ev = store.events.find((e) => e.id === id);
    if (!ev || !["published", "registration_open"].includes(ev.status)) {
      return NextResponse.json({ error: "Event registration is not open." }, { status: 400 });
    }
    const exists = store.eventRegistrations.find(
      (r) => r.event_id === id && r.profile_id === profile.id
    );
    if (exists) {
      return NextResponse.json({ error: "Already registered for this event." }, { status: 409 });
    }
    const reg = { id: newDemoUuid(), event_id: id, profile_id: profile.id, status: "registered" };
    store.eventRegistrations.push(reg);
    writeDemoStore(store);
    return NextResponse.json({ registration: reg }, { status: 201 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in to register." }, { status: 401 });

  const { data: event } = await supabase
    .from("events")
    .select("id, title, status, participant_limit")
    .eq("id", id)
    .single();

  if (!event || !["published", "registration_open"].includes(event.status)) {
    return NextResponse.json({ error: "Event registration is not open." }, { status: 400 });
  }

  if (event.participant_limit) {
    const { count } = await supabase
      .from("event_registrations")
      .select("*", { count: "exact", head: true })
      .eq("event_id", id)
      .in("status", ["registered", "attended"]);
    if ((count ?? 0) >= event.participant_limit) {
      return NextResponse.json({ error: "Event capacity reached." }, { status: 409 });
    }
  }

  const { data, error } = await supabase
    .from("event_registrations")
    .insert({
      event_id: id,
      profile_id: user.id,
      status: "registered",
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "Already registered for this event." }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await supabase.from("notifications").insert({
    user_id: user.id,
    type: "event_registration",
    title: "Event Registration Confirmed",
    message: `You are registered for ${event.title}.`,
    link_url: `/dashboard/gamer`,
  });

  return NextResponse.json({ registration: data }, { status: 201 });
}
