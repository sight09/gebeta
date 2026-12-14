import { afterEach, describe, expect, it, vi } from "vitest";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { DEMO_USER_IDS, resetDemoStore } from "@/lib/demo/store";

describe("Demo Mode Flag & Store", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it("is disabled by default when GEBETA_DEMO_MODE is unset or false", () => {
    vi.stubEnv("GEBETA_DEMO_MODE", "");
    expect(isDemoModeEnabled()).toBe(false);

    vi.stubEnv("GEBETA_DEMO_MODE", "false");
    expect(isDemoModeEnabled()).toBe(false);
  });

  it("is enabled only when GEBETA_DEMO_MODE=true is explicitly set", () => {
    vi.stubEnv("GEBETA_DEMO_MODE", "true");
    expect(isDemoModeEnabled()).toBe(true);

    vi.stubEnv("NODE_ENV", "production");
    expect(isDemoModeEnabled()).toBe(true);
  });

  it("initializes demo profiles for all 5 roles and sample zone/booking records", () => {
    const store = resetDemoStore();
    expect(store.profiles).toHaveLength(5);
    expect(store.profiles.map((p) => p.id)).toContain(DEMO_USER_IDS.gamer);
    expect(store.profiles.map((p) => p.id)).toContain(DEMO_USER_IDS.admin);
    expect(store.zones.length).toBeGreaterThanOrEqual(2);
    expect(store.zones.every((z) => z.name.length > 0 && z.city.length > 0)).toBe(true);
    expect(store.bookings.length).toBeGreaterThanOrEqual(1);
  });
});
