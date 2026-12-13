import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type {
  Announcement,
  Booking,
  Community,
  EthiopianGame,
  GameDeveloper,
  GamingZone,
  GamingZoneEquipment,
  GamingZoneGame,
  GamingZoneImage,
  GebetaEvent,
  Notification,
  Organization,
  Profile,
  Report,
  Team,
  Tournament,
  TournamentMatch,
  TournamentRegistration,
  UserRole,
} from "@/types/database";

export interface DemoStoreData {
  profiles: Profile[];
  connections: Array<{ follower_id: string; following_id: string }>;
  zones: GamingZone[];
  zoneImages: GamingZoneImage[];
  zoneGames: GamingZoneGame[];
  zoneEquipment: GamingZoneEquipment[];
  bookings: Booking[];
  developers: GameDeveloper[];
  games: EthiopianGame[];
  organizations: Organization[];
  communities: Community[];
  communityMembers: Array<{ community_id: string; profile_id: string; role: string }>;
  teams: Team[];
  tournaments: Tournament[];
  tournamentRegistrations: TournamentRegistration[];
  tournamentMatches: TournamentMatch[];
  events: GebetaEvent[];
  eventRegistrations: Array<{ id: string; event_id: string; profile_id: string; status: string }>;
  notifications: Notification[];
  reports: Report[];
  announcements: Announcement[];
}

export const DEMO_USER_IDS: Record<UserRole, string> = {
  gamer: "00000000-0000-4000-8000-000000000001",
  zone_owner: "00000000-0000-4000-8000-000000000002",
  org_rep: "00000000-0000-4000-8000-000000000003",
  tournament_organizer: "00000000-0000-4000-8000-000000000004",
  admin: "00000000-0000-4000-8000-000000000005",
};

const STORE_FILE_PATH = path.join(os.tmpdir(), "gebeta-demo-store-v1.json");

function createInitialDemoData(): DemoStoreData {
  const now = new Date().toISOString();
  const nextWeek = new Date(Date.now() + 7 * 86400_000).toISOString();
  const tomorrowDate = new Date(Date.now() + 86400_000).toISOString().split("T")[0];

  const profiles: Profile[] = [
    {
      id: DEMO_USER_IDS.gamer,
      username: "demo_gamer",
      display_name: "Dawit Tesfaye (Demo Gamer)",
      role: "gamer",
      avatar_url: null,
      bio: "Sample gamer account for local GEBETA testing.",
      city: "Addis Ababa",
      country: "Ethiopia",
      favorite_games: ["EA Sports FC 25", "Tekken 8", "Valorant"],
      gaming_interests: ["Fighting Games", "Esports", "LAN Events"],
      achievements: [{ title: "Demo Beta Tester", description: "Local dev account" }],
      is_minor: false,
      hide_contact_info: true,
      is_suspended: false,
      suspended_reason: null,
      created_at: now,
      updated_at: now,
    },
    {
      id: DEMO_USER_IDS.zone_owner,
      username: "demo_owner",
      display_name: "Selamawit Bekele (Demo Owner)",
      role: "zone_owner",
      avatar_url: null,
      bio: "Sample gaming zone owner account for local booking tests.",
      city: "Addis Ababa",
      country: "Ethiopia",
      favorite_games: ["EA Sports FC 25", "Counter-Strike 2"],
      gaming_interests: ["Gaming Cafes", "Community Nights"],
      achievements: [],
      is_minor: false,
      hide_contact_info: true,
      is_suspended: false,
      suspended_reason: null,
      created_at: now,
      updated_at: now,
    },
    {
      id: DEMO_USER_IDS.org_rep,
      username: "demo_org",
      display_name: "Yonas Alemu (Demo Org Rep)",
      role: "org_rep",
      avatar_url: null,
      bio: "Sample esports organization representative.",
      city: "Addis Ababa",
      country: "Ethiopia",
      favorite_games: ["Dota 2", "Counter-Strike 2"],
      gaming_interests: ["Team Management", "Campus Esports"],
      achievements: [],
      is_minor: false,
      hide_contact_info: true,
      is_suspended: false,
      suspended_reason: null,
      created_at: now,
      updated_at: now,
    },
    {
      id: DEMO_USER_IDS.tournament_organizer,
      username: "demo_organizer",
      display_name: "Kaleb Girma (Demo Organizer)",
      role: "tournament_organizer",
      avatar_url: null,
      bio: "Sample tournament organizer for bracket and match testing.",
      city: "Adama",
      country: "Ethiopia",
      favorite_games: ["Tekken 8", "Street Fighter 6"],
      gaming_interests: ["Tournament Brackets", "FGC"],
      achievements: [],
      is_minor: false,
      hide_contact_info: true,
      is_suspended: false,
      suspended_reason: null,
      created_at: now,
      updated_at: now,
    },
    {
      id: DEMO_USER_IDS.admin,
      username: "demo_admin",
      display_name: "GEBETA Admin (Demo)",
      role: "admin",
      avatar_url: null,
      bio: "Local administrator account for moderation and verification testing.",
      city: "Addis Ababa",
      country: "Ethiopia",
      favorite_games: [],
      gaming_interests: ["Platform Trust", "Moderation"],
      achievements: [],
      is_minor: false,
      hide_contact_info: true,
      is_suspended: false,
      suspended_reason: null,
      created_at: now,
      updated_at: now,
    },
  ];

  const zone1Id = "10000000-0000-4000-8000-000000000001";
  const zone2Id = "10000000-0000-4000-8000-000000000002";
  const zone3Id = "10000000-0000-4000-8000-000000000003";

  const zones: GamingZone[] = [
    {
      id: zone1Id,
      owner_id: DEMO_USER_IDS.zone_owner,
      slug: "demo-bole-gaming-hub",
      name: "[DEMO] Bole Gaming Hub",
      description:
        "Sample gaming lounge record for local testing. Features PC stations, PS5 booths, and local casual nights.",
      city: "Addis Ababa",
      subcity_area: "Bole",
      address: "Sample Street 12, Bole (Demo Record)",
      latitude: 9.0054,
      longitude: 38.7636,
      contact_phone: "+251 900 000 001",
      contact_email: "demo-bole@example.invalid",
      website_url: null,
      operating_hours: { weekdays: "10:00 - 22:00", weekends: "09:00 - 23:00" },
      pricing_summary: "Sample demo rate — confirm with facility",
      pricing_verified: false,
      verification_status: "verified",
      verified_by: DEMO_USER_IDS.admin,
      verified_at: now,
      rejection_reason: null,
      cover_image_url: null,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: zone2Id,
      owner_id: DEMO_USER_IDS.zone_owner,
      slug: "demo-adama-arena",
      name: "[DEMO] Adama Esports Lounge",
      description:
        "Sample regional console and fighting-game hub in Adama for testing city filters and OpenStreetMap pins.",
      city: "Adama",
      subcity_area: "Center",
      address: "Sample Avenue 4, Adama (Demo Record)",
      latitude: 8.54,
      longitude: 39.27,
      contact_phone: "+251 900 000 002",
      contact_email: null,
      website_url: null,
      operating_hours: { weekdays: "11:00 - 21:00", weekends: "10:00 - 22:00" },
      pricing_summary: "Sample demo rate",
      pricing_verified: true,
      verification_status: "verified",
      verified_by: DEMO_USER_IDS.admin,
      verified_at: now,
      rejection_reason: null,
      cover_image_url: null,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: zone3Id,
      owner_id: DEMO_USER_IDS.zone_owner,
      slug: "demo-piassa-pending",
      name: "[DEMO] Piassa Console Spot (Pending Review)",
      description:
        "Sample unverified zone submission waiting in the Admin approval queue.",
      city: "Addis Ababa",
      subcity_area: "Piassa",
      address: "Sample Road 8, Piassa (Demo Record)",
      latitude: 9.033,
      longitude: 38.75,
      contact_phone: "+251 900 000 003",
      contact_email: null,
      website_url: null,
      operating_hours: { weekdays: "10:00 - 20:00" },
      pricing_summary: null,
      pricing_verified: false,
      verification_status: "pending",
      verified_by: null,
      verified_at: null,
      rejection_reason: null,
      cover_image_url: null,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
  ];

  const zoneGames: GamingZoneGame[] = [
    { id: "20000000-0000-4000-8000-000000000001", zone_id: zone1Id, game_title: "EA Sports FC 25", platform: "PlayStation 5", notes: null, created_at: now },
    { id: "20000000-0000-4000-8000-000000000002", zone_id: zone1Id, game_title: "Valorant", platform: "PC", notes: null, created_at: now },
    { id: "20000000-0000-4000-8000-000000000003", zone_id: zone2Id, game_title: "Tekken 8", platform: "PlayStation 5", notes: null, created_at: now },
  ];

  const zoneEquipment: GamingZoneEquipment[] = [
    { id: "30000000-0000-4000-8000-000000000001", zone_id: zone1Id, equipment_type: "PC", name: "Demo Gaming PC", specs: "RTX 4060 / 16GB RAM / 144Hz", quantity: 10, hourly_rate_etb: null, created_at: now },
    { id: "30000000-0000-4000-8000-000000000002", zone_id: zone1Id, equipment_type: "PlayStation 5", name: "PS5 Lounge Booth", specs: "4K 60Hz TV, 2 DualSense", quantity: 4, hourly_rate_etb: null, created_at: now },
    { id: "30000000-0000-4000-8000-000000000003", zone_id: zone2Id, equipment_type: "PlayStation 5", name: "Fighting Game Station", specs: "Low-latency monitor", quantity: 6, hourly_rate_etb: null, created_at: now },
  ];

  const bookings: Booking[] = [
    {
      id: "40000000-0000-4000-8000-000000000001",
      zone_id: zone1Id,
      gamer_id: DEMO_USER_IDS.gamer,
      preferred_date: tomorrowDate,
      preferred_time: "15:00",
      duration_hours: 2,
      player_count: 2,
      requested_equipment: "PlayStation 5 — PS5 Lounge Booth",
      contact_phone: "+251 900 000 099",
      notes: "Sample pending booking request for owner testing.",
      status: "pending",
      owner_response: null,
      responded_by: null,
      responded_at: null,
      created_at: now,
      updated_at: now,
    },
  ];

  const devId = "50000000-0000-4000-8000-000000000001";
  const developers: GameDeveloper[] = [
    {
      id: devId,
      profile_id: DEMO_USER_IDS.gamer,
      name: "[DEMO] Addis Indie Studio",
      slug: "demo-addis-indie",
      bio: "Sample local developer profile for testing Pillar E.",
      city: "Addis Ababa",
      website_url: null,
      contact_email: null,
      logo_url: null,
      is_verified: true,
      created_at: now,
      updated_at: now,
    },
  ];

  const games: EthiopianGame[] = [
    {
      id: "51000000-0000-4000-8000-000000000001",
      developer_id: devId,
      submitted_by: DEMO_USER_IDS.gamer,
      slug: "demo-highland-runners",
      title: "[DEMO] Highland Runners",
      tagline: "Sample Ethiopian arcade runner project",
      description:
        "Demonstration Ethiopian game listing used for testing the local Game Discovery showcase.",
      category: "Action",
      platforms: ["PC", "Android"],
      release_status: "beta",
      cover_image_url: null,
      screenshots: [],
      play_url: null,
      approval_status: "verified",
      reviewed_by: DEMO_USER_IDS.admin,
      reviewed_at: now,
      created_at: now,
      updated_at: now,
    },
    {
      id: "51000000-0000-4000-8000-000000000002",
      developer_id: devId,
      submitted_by: DEMO_USER_IDS.gamer,
      slug: "demo-axum-strategy",
      title: "[DEMO] Axum Tactics (Pending Review)",
      tagline: "Sample pending developer submission",
      description: "Waiting for admin approval in the Admin Dashboard.",
      category: "Strategy",
      platforms: ["PC"],
      release_status: "in_development",
      cover_image_url: null,
      screenshots: [],
      play_url: null,
      approval_status: "pending",
      reviewed_by: null,
      reviewed_at: null,
      created_at: now,
      updated_at: now,
    },
  ];

  const orgId = "60000000-0000-4000-8000-000000000001";
  const organizations: Organization[] = [
    {
      id: orgId,
      owner_id: DEMO_USER_IDS.org_rep,
      slug: "demo-abyssinia-esports",
      name: "[DEMO] Abyssinia Esports Club",
      description: "Sample verified organization record for local testing.",
      org_type: "esports_org",
      city: "Addis Ababa",
      logo_url: null,
      banner_url: null,
      website_url: null,
      contact_email: null,
      verification_status: "verified",
      verified_by: DEMO_USER_IDS.admin,
      verified_at: now,
      created_at: now,
      updated_at: now,
    },
    {
      id: "60000000-0000-4000-8000-000000000002",
      owner_id: DEMO_USER_IDS.org_rep,
      slug: "demo-campus-club-pending",
      name: "[DEMO] University Gaming Guild (Pending)",
      description: "Sample pending organization awaiting admin verification.",
      org_type: "university_club",
      city: "Bahir Dar",
      logo_url: null,
      banner_url: null,
      website_url: null,
      contact_email: null,
      verification_status: "pending",
      verified_by: null,
      verified_at: null,
      created_at: now,
      updated_at: now,
    },
  ];

  const teams: Team[] = [
    {
      id: "61000000-0000-4000-8000-000000000001",
      organization_id: orgId,
      captain_id: DEMO_USER_IDS.org_rep,
      name: "[DEMO] Lions Five",
      tag: "LION",
      game_title: "Counter-Strike 2",
      logo_url: null,
      created_at: now,
      updated_at: now,
    },
  ];

  const commId = "70000000-0000-4000-8000-000000000001";
  const communities: Community[] = [
    {
      id: commId,
      creator_id: DEMO_USER_IDS.gamer,
      organization_id: orgId,
      slug: "demo-addis-fighting-games",
      name: "[DEMO] Addis Fighting Game Community",
      description: "Sample community for Tekken 8 & Street Fighter 6 casual meetups.",
      focus_game: "Tekken 8",
      city: "Addis Ababa",
      is_public: true,
      cover_image_url: null,
      moderation_status: "active",
      created_at: now,
      updated_at: now,
    },
  ];

  const tournId = "80000000-0000-4000-8000-000000000001";
  const tournaments: Tournament[] = [
    {
      id: tournId,
      organizer_id: DEMO_USER_IDS.tournament_organizer,
      organization_id: orgId,
      zone_id: zone1Id,
      slug: "demo-addis-tekken-open",
      title: "[DEMO] Addis Tekken 8 Open",
      description:
        "Sample open-registration tournament for testing registration, scheduling, and match scoring.",
      banner_url: null,
      game_title: "Tekken 8",
      format: "physical",
      competition_type: "solo",
      bracket_format: "single_elimination",
      location: "Sample Bole Venue",
      city: "Addis Ababa",
      start_date: nextWeek,
      end_date: null,
      registration_deadline: nextWeek,
      participant_limit: 32,
      rules: "Standard double-game FT2 rounds. Demo rules.",
      prize_info: "Sample community recognition",
      status: "registration_open",
      created_at: now,
      updated_at: now,
    },
  ];

  const tournamentMatches: TournamentMatch[] = [
    {
      id: "81000000-0000-4000-8000-000000000001",
      tournament_id: tournId,
      round_number: 1,
      match_label: "Qualifier A",
      participant_a_name: "Demo Player 1",
      participant_b_name: "Demo Player 2",
      scheduled_at: nextWeek,
      score_a: null,
      score_b: null,
      winner_name: null,
      status: "scheduled",
      created_at: now,
      updated_at: now,
    },
  ];

  const events: GebetaEvent[] = [
    {
      id: "90000000-0000-4000-8000-000000000001",
      organizer_id: DEMO_USER_IDS.tournament_organizer,
      community_id: commId,
      organization_id: orgId,
      zone_id: zone1Id,
      slug: "demo-game-dev-workshop",
      title: "[DEMO] Ethiopian Game Dev & Esports Meetup",
      description: "Sample workshop & community meetup for local testing.",
      image_url: null,
      game_title: null,
      category: "workshop",
      format: "physical",
      location: "Addis Ababa (Demo)",
      city: "Addis Ababa",
      start_date: nextWeek,
      end_date: null,
      registration_deadline: null,
      participant_limit: 50,
      status: "registration_open",
      created_at: now,
      updated_at: now,
    },
  ];

  const notifications: Notification[] = [
    {
      id: "a0000000-0000-4000-8000-000000000001",
      user_id: DEMO_USER_IDS.zone_owner,
      type: "booking_request",
      title: "New Booking Request (Demo)",
      message: "Dawit Tesfaye requested [DEMO] Bole Gaming Hub.",
      link_url: "/dashboard/owner",
      is_read: false,
      metadata: {},
      created_at: now,
    },
    {
      id: "a0000000-0000-4000-8000-000000000002",
      user_id: DEMO_USER_IDS.gamer,
      type: "platform",
      title: "Welcome to GEBETA Demo Mode",
      message: "Explore zones, submit bookings, and switch roles on /login.",
      link_url: "/zones",
      is_read: false,
      metadata: {},
      created_at: now,
    },
  ];

  const reports: Report[] = [
    {
      id: "b0000000-0000-4000-8000-000000000001",
      reporter_id: DEMO_USER_IDS.gamer,
      target_type: "gaming_zone",
      target_id: zone3Id,
      reason: "Sample report for admin queue testing",
      details: "Demonstration moderation item.",
      status: "open",
      reviewed_by: null,
      resolution_notes: null,
      created_at: now,
      updated_at: now,
    },
  ];

  return {
    profiles,
    connections: [],
    zones,
    zoneImages: [],
    zoneGames,
    zoneEquipment,
    bookings,
    developers,
    games,
    organizations,
    communities,
    communityMembers: [
      { community_id: commId, profile_id: DEMO_USER_IDS.gamer, role: "admin" },
    ],
    teams,
    tournaments,
    tournamentRegistrations: [],
    tournamentMatches,
    events,
    eventRegistrations: [],
    notifications,
    reports,
    announcements: [],
  };
}

export function readDemoStore(): DemoStoreData {
  try {
    if (fs.existsSync(STORE_FILE_PATH)) {
      const raw = fs.readFileSync(STORE_FILE_PATH, "utf8");
      return JSON.parse(raw) as DemoStoreData;
    }
  } catch {
    // Fall back to fresh initial store if unreadable
  }
  const initial = createInitialDemoData();
  writeDemoStore(initial);
  return initial;
}

export function writeDemoStore(data: DemoStoreData): void {
  fs.writeFileSync(STORE_FILE_PATH, JSON.stringify(data, null, 2), "utf8");
}

export function resetDemoStore(): DemoStoreData {
  const fresh = createInitialDemoData();
  writeDemoStore(fresh);
  return fresh;
}

export function newDemoUuid(): string {
  return crypto.randomUUID();
}
