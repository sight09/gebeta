import { describe, expect, it } from "vitest";
import {
  bookingCreateSchema,
  gameSubmissionSchema,
  registerSchema,
} from "@/lib/validation/schemas";
import { isSafeHttpUrl, slugify } from "@/lib/utils";
import { checkRateLimit } from "@/lib/rate-limit";

describe("Validation Schemas & Security Checks", () => {
  it("rejects admin self-assignment in registration schema", () => {
    const res = registerSchema.safeParse({
      email: "user@example.com",
      password: "StrongPassword123",
      confirmPassword: "StrongPassword123",
      username: "player_one",
      displayName: "Player One",
      role: "admin",
      city: "Addis Ababa",
      isMinor: false,
    });
    expect(res.success).toBe(false);
  });

  it("accepts valid gamer registration", () => {
    const res = registerSchema.safeParse({
      email: "user@example.com",
      password: "StrongPassword123",
      confirmPassword: "StrongPassword123",
      username: "addis_gamer",
      displayName: "Addis Gamer",
      role: "gamer",
      city: "Addis Ababa",
      isMinor: true,
    });
    expect(res.success).toBe(true);
  });

  it("rejects booking dates in the past and invalid time formats", () => {
    const res = bookingCreateSchema.safeParse({
      zone_id: "11111111-1111-4111-8111-111111111111",
      preferred_date: "2020-01-01",
      preferred_time: "25:99",
      duration_hours: 2,
      player_count: 1,
      contact_phone: "+251911000000",
    });
    expect(res.success).toBe(false);
  });

  it("rejects unsafe javascript: URLs in game submissions", () => {
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("https://gebeta.et")).toBe(true);

    const res = gameSubmissionSchema.safeParse({
      developer_name: "Addis Indie",
      title: "Sample Game",
      description: "A valid game description with at least twenty characters.",
      category: "Action",
      platforms: ["PC"],
      release_status: "alpha",
      play_url: "javascript:alert(1)",
    });
    expect(res.success).toBe(false);
  });

  it("generates clean URL slugs", () => {
    expect(slugify("Bole Esports Arena! 2026")).toBe("bole-esports-arena-2026");
  });

  it("enforces sliding window rate limits", () => {
    const key = `test-key-${Date.now()}`;
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(false);
  });
});
