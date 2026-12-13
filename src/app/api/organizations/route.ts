import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { organizationCreateSchema } from "@/lib/validation/schemas";
import { uniqueSlug } from "@/lib/utils";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { getDemoApiProfile } from "@/lib/demo/auth";
import { newDemoUuid, readDemoStore, writeDemoStore } from "@/lib/demo/store";

export async function GET() {
  if (isDemoModeEnabled()) {
    const store = readDemoStore();
    return NextResponse.json({
      organizations: store.organizations.filter((o) => o.verification_status === "verified"),
    });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ organizations: [] });

  const { data, error } = await supabase
    .from("organizations")
    .select("*")
    .eq("verification_status", "verified")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ organizations: data ?? [] });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = organizationCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid organization data" },
      { status: 400 }
    );
  }

  if (isDemoModeEnabled()) {
    const profile = await getDemoApiProfile();
    if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!["org_rep", "admin"].includes(profile.role)) {
      return NextResponse.json(
        { error: "Only Organization Representatives or Admins can create organizations." },
        { status: 403 }
      );
    }
    const store = readDemoStore();
    const now = new Date().toISOString();
    const org = {
      id: newDemoUuid(),
      owner_id: profile.id,
      slug: uniqueSlug(parsed.data.name),
      name: parsed.data.name,
      description: parsed.data.description,
      org_type: parsed.data.org_type,
      city: parsed.data.city || null,
      logo_url: null,
      banner_url: null,
      website_url: parsed.data.website_url || null,
      contact_email: parsed.data.contact_email || null,
      verification_status: "pending" as const,
      verified_by: null,
      verified_at: null,
      created_at: now,
      updated_at: now,
    };
    store.organizations.unshift(org);
    writeDemoStore(store);
    return NextResponse.json({ organization: org }, { status: 201 });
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

  if (!profile || profile.is_suspended || !["org_rep", "admin"].includes(profile.role)) {
    return NextResponse.json(
      { error: "Only Organization Representatives or Admins can create organizations." },
      { status: 403 }
    );
  }

  const { data, error } = await supabase
    .from("organizations")
    .insert({
      owner_id: user.id,
      slug: uniqueSlug(parsed.data.name),
      name: parsed.data.name,
      description: parsed.data.description,
      org_type: parsed.data.org_type,
      city: parsed.data.city || null,
      website_url: parsed.data.website_url || null,
      contact_email: parsed.data.contact_email || null,
      verification_status: "pending",
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await supabase.from("organization_members").insert({
    organization_id: data.id,
    profile_id: user.id,
    member_role: "representative",
  });

  return NextResponse.json({ organization: data }, { status: 201 });
}
