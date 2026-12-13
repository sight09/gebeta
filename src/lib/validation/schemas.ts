import { z } from "zod";
import { isSafeHttpUrl } from "@/lib/utils";

const safeOptionalUrl = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v === "" ? undefined : v))
  .refine((v) => v === undefined || isSafeHttpUrl(v), {
    message: "Must be a valid http:// or https:// URL",
  });

export const registerSchema = z
  .object({
    email: z.string().trim().email("Enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password is too long"),
    confirmPassword: z.string(),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9_]{3,30}$/, "Username must be 3-30 lowercase letters, numbers, or underscores"),
    displayName: z
      .string()
      .trim()
      .min(2, "Display name must be at least 2 characters")
      .max(60, "Display name is too long"),
    role: z.enum(["gamer", "zone_owner", "org_rep", "tournament_organizer"]),
    city: z.string().trim().min(2, "Select or enter your city").max(60),
    isMinor: z.boolean().default(false),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export const profileUpdateSchema = z.object({
  display_name: z.string().trim().min(2).max(60),
  bio: z.string().trim().max(500).optional(),
  city: z.string().trim().max(60).optional(),
  favorite_games: z.array(z.string().trim().min(1).max(60)).max(15),
  gaming_interests: z.array(z.string().trim().min(1).max(40)).max(15),
  hide_contact_info: z.boolean().default(true),
  is_minor: z.boolean().default(false),
});

export const gamingZoneSchema = z.object({
  name: z.string().trim().min(3, "Zone name must be at least 3 characters").max(100),
  description: z.string().trim().min(20, "Provide a clear description (min 20 characters)").max(2000),
  city: z.string().trim().min(2, "City is required").max(60),
  subcity_area: z.string().trim().max(80).optional(),
  address: z.string().trim().min(5, "Street/area address is required").max(200),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  contact_phone: z.string().trim().min(7, "Valid contact phone required").max(30),
  contact_email: z.string().trim().email().optional().or(z.literal("")),
  website_url: safeOptionalUrl,
  pricing_summary: z.string().trim().max(400).optional(),
  operating_hours: z.record(z.string().max(60)).default({}),
});

export const bookingCreateSchema = z.object({
  zone_id: z.string().uuid("Invalid gaming zone ID"),
  preferred_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format")
    .refine((dateStr) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const selected = new Date(`${dateStr}T00:00:00`);
      return selected >= today;
    }, "Booking date cannot be in the past"),
  preferred_time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM 24-hour time format"),
  duration_hours: z.number().int().min(1).max(12),
  player_count: z.number().int().min(1).max(20),
  requested_equipment: z.string().trim().max(120).optional(),
  contact_phone: z
    .string()
    .trim()
    .min(7, "Provide a reachable phone number")
    .max(25),
  notes: z.string().trim().max(500).optional(),
});

export const bookingDecisionSchema = z.object({
  status: z.enum(["accepted", "rejected", "cancelled", "completed"]),
  owner_response: z.string().trim().max(500).optional(),
});

export const tournamentCreateSchema = z.object({
  title: z.string().trim().min(4).max(120),
  description: z.string().trim().min(20).max(3000),
  game_title: z.string().trim().min(2).max(80),
  format: z.enum(["online", "physical", "hybrid"]),
  competition_type: z.enum(["solo", "team"]),
  bracket_format: z.enum([
    "single_elimination",
    "double_elimination",
    "round_robin",
    "swiss",
    "custom",
  ]),
  location: z.string().trim().max(150).optional(),
  city: z.string().trim().max(60).optional(),
  start_date: z.string().min(1, "Start date is required"),
  end_date: z.string().optional(),
  registration_deadline: z.string().optional(),
  participant_limit: z.number().int().min(2).max(1024).nullable().optional(),
  rules: z.string().trim().max(4000).optional(),
  prize_info: z.string().trim().max(400).optional(),
  status: z
    .enum([
      "draft",
      "published",
      "registration_open",
      "registration_closed",
      "ongoing",
      "completed",
      "cancelled",
    ])
    .default("registration_open"),
});

export const tournamentMatchSchema = z.object({
  tournament_id: z.string().uuid(),
  round_number: z.number().int().min(1).max(20),
  match_label: z.string().trim().min(2).max(80),
  participant_a_name: z.string().trim().min(1).max(80),
  participant_b_name: z.string().trim().min(1).max(80),
  scheduled_at: z.string().optional(),
  score_a: z.number().int().min(0).nullable().optional(),
  score_b: z.number().int().min(0).nullable().optional(),
  winner_name: z.string().trim().max(80).optional(),
  status: z.enum(["scheduled", "live", "completed", "cancelled"]).default("scheduled"),
});

export const eventCreateSchema = z.object({
  title: z.string().trim().min(4).max(120),
  description: z.string().trim().min(20).max(3000),
  game_title: z.string().trim().max(80).optional(),
  category: z.enum(["tournament", "meetup", "workshop", "watch_party", "community_night"]),
  format: z.enum(["online", "physical"]),
  location: z.string().trim().max(150).optional(),
  city: z.string().trim().max(60).optional(),
  start_date: z.string().min(1, "Start date is required"),
  end_date: z.string().optional(),
  registration_deadline: z.string().optional(),
  participant_limit: z.number().int().min(1).max(2000).nullable().optional(),
  status: z
    .enum([
      "draft",
      "published",
      "registration_open",
      "registration_closed",
      "ongoing",
      "completed",
      "cancelled",
    ])
    .default("registration_open"),
});

export const organizationCreateSchema = z.object({
  name: z.string().trim().min(3).max(100),
  description: z.string().trim().min(20).max(2000),
  org_type: z.enum([
    "esports_org",
    "gaming_club",
    "university_club",
    "sponsor",
    "developer_collective",
  ]),
  city: z.string().trim().max(60).optional(),
  website_url: safeOptionalUrl,
  contact_email: z.string().trim().email().optional().or(z.literal("")),
});

export const communityCreateSchema = z.object({
  name: z.string().trim().min(3).max(100),
  description: z.string().trim().min(15).max(1500),
  focus_game: z.string().trim().max(80).optional(),
  city: z.string().trim().max(60).optional(),
  is_public: z.boolean().default(true),
});

export const gameSubmissionSchema = z.object({
  developer_name: z.string().trim().min(2).max(100),
  developer_city: z.string().trim().max(60).optional(),
  developer_bio: z.string().trim().max(600).optional(),
  developer_website: safeOptionalUrl,
  title: z.string().trim().min(2).max(100),
  tagline: z.string().trim().max(160).optional(),
  description: z.string().trim().min(20).max(3000),
  category: z.string().trim().min(2).max(60),
  platforms: z.array(z.string().trim().min(1).max(40)).min(1, "Select at least one platform"),
  release_status: z.enum(["in_development", "alpha", "beta", "released"]),
  play_url: safeOptionalUrl,
});

export const reportCreateSchema = z.object({
  target_type: z.enum([
    "profile",
    "gaming_zone",
    "tournament",
    "event",
    "community",
    "organization",
    "game",
  ]),
  target_id: z.string().uuid(),
  reason: z.string().trim().min(4).max(120),
  details: z.string().trim().max(1000).optional(),
});

export const announcementSchema = z.object({
  scope: z.enum(["platform", "zone", "organization", "community", "tournament"]),
  scope_id: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(4).max(140),
  body: z.string().trim().min(10).max(2000),
  is_pinned: z.boolean().default(false),
});
