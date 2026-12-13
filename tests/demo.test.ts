import { afterEach, describe, expect, it, vi } from "vitest";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { DEMO_USER_IDS, resetDemoStore } from "@/lib/demo/store";

describe("Local Demo Mode Guard & Store", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it("is strictly disabled when NODE_ENV is production even if GEBETA_DEMO_MODE=true", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("GEBETA_DEMO_MODE", "true");
    expect(isDemoModeEnabled()).toBe(false);
  });

  it("is enabled only in non-production when GEBETA_DEMO_MODE=true", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("GEBETA_DEMO_MODE", "true");
    expect(isDemoModeEnabled()).toBe(true);

    vi.stubEnv("GEBETA_DEMO_MODE", "false");
    expect(isDemoModeEnabled()).toBe(false);
  });

  it("initializes all 5 demo profiles and sample records without demo labels", () => {
    const store = resetDemoStore();
    expect(store.profiles).toHaveLength(5);
    expect(store.profiles.map((p) => p.id)).toContain(DEMO_USER_IDS.gamer);
    expect(store.profiles.map((p) => p.id)).toContain(DEMO_USER_IDS.admin);
    expect(store.zones).toHaveLength(3);
    expect(JSON.stringify(store).toLowerCase()).not.toContain("demo");
    expect(store.bookings.length).toBeGreaterThanOrEqual(1);
  });
});
