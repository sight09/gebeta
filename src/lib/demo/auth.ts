import { cookies } from "next/headers";
import { DEMO_COOKIE_NAME, isDemoModeEnabled } from "./config";
import { readDemoStore } from "./store";
import type { Profile } from "@/types/database";

export async function getDemoApiProfile(): Promise<Profile | null> {
  if (!isDemoModeEnabled()) return null;
  const cookieStore = await cookies();
  const userId = cookieStore.get(DEMO_COOKIE_NAME)?.value;
  if (!userId) return null;
  const store = readDemoStore();
  return store.profiles.find((p) => p.id === userId) ?? null;
}
