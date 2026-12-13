import { NextResponse } from "next/server";
import { DEMO_COOKIE_NAME, isDemoModeEnabled } from "@/lib/demo/config";
import { DEMO_USER_IDS, readDemoStore } from "@/lib/demo/store";
import { getDashboardPathForRole } from "@/lib/auth/roles";
import type { UserRole } from "@/types/database";

const ALLOWED_DEMO_ROLES: UserRole[] = [
  "gamer",
  "zone_owner",
  "org_rep",
  "tournament_organizer",
  "admin",
];

export async function POST(req: Request) {
  if (!isDemoModeEnabled()) {
    return NextResponse.json({ error: "Demo mode is disabled." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const role = body?.role as UserRole | undefined;

  if (!role || !ALLOWED_DEMO_ROLES.includes(role)) {
    return NextResponse.json({ error: "Invalid demo role." }, { status: 400 });
  }

  const store = readDemoStore();
  const targetId = DEMO_USER_IDS[role];
  const profile = store.profiles.find((p) => p.id === targetId);
  if (!profile) {
    return NextResponse.json({ error: "Demo profile missing." }, { status: 404 });
  }

  const res = NextResponse.json({
    profile,
    redirectTo: getDashboardPathForRole(role),
  });

  res.cookies.set(DEMO_COOKIE_NAME, profile.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24,
  });

  return res;
}
