import { NextResponse } from "next/server";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { resetDemoStore } from "@/lib/demo/store";

export async function POST() {
  if (!isDemoModeEnabled()) {
    return NextResponse.json({ error: "Demo mode is disabled." }, { status: 404 });
  }

  resetDemoStore();
  return NextResponse.json({ ok: true });
}
