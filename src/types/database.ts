export type UserRole =
  | "gamer"
  | "zone_owner"
  | "org_rep"
  | "tournament_organizer"
  | "admin";

export type VerificationStatus = "pending" | "verified" | "rejected" | "suspended";

export type BookingStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "cancelled"
  | "completed";

export type EventStatus =
  | "draft"
  | "published"
  | "registration_open"
  | "registration_closed"
  | "ongoing"
  | "completed"
  | "cancelled";

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  role: UserRole;
  avatar_url: string | null;
  bio: string | null;
  city: string | null;
  country: string;
  favorite_games: string[];
  gaming_interests: string[];
  achievements: Array<{ title: string; date?: string; description?: string }>;
  is_minor: boolean;
  hide_contact_info: boolean;
  is_suspended: boolean;
  suspended_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface GamingZone {
  id: string;
  owner_id: string;
  slug: string;
  name: string;
  description: string;
  city: string;
  subcity_area: string | null;
  address: string;
  latitude: number | null;
  longitude: number | null;
  contact_phone: string | null;
  contact_email: string | null;
  website_url: string | null;
  operating_hours: Record<string, string>;
  pricing_summary: string | null;
  pricing_verified: boolean;
  verification_status: VerificationStatus;
  verified_by: string | null;
  verified_at: string | null;
  rejection_reason: string | null;
  cover_image_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface GamingZoneImage {
  id: string;
  zone_id: string;
  image_url: string;
  caption: string | null;
  sort_order: number;
  created_at: string;
}

export interface GamingZoneGame {
  id: string;
  zone_id: string;
  game_title: string;
  platform: string;
  notes: string | null;
  created_at: string;
}

export interface GamingZoneEquipment {
  id: string;
  zone_id: string;
  equipment_type: string;
  name: string;
  specs: string | null;
  quantity: number | null;
  hourly_rate_etb: number | null;
  created_at: string;
}

export interface Booking {
  id: string;
  zone_id: string;
  gamer_id: string;
  preferred_date: string;
  preferred_time: string;
  duration_hours: number;
  player_count: number;
  requested_equipment: string | null;
  contact_phone: string;
  notes: string | null;
  status: BookingStatus;
  owner_response: string | null;
  responded_by: string | null;
  responded_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface GameDeveloper {
  id: string;
  profile_id: string | null;
  name: string;
  slug: string;
  bio: string | null;
  city: string | null;
  website_url: string | null;
  contact_email: string | null;
  logo_url: string | null;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface EthiopianGame {
  id: string;
  developer_id: string;
  submitted_by: string;
  slug: string;
  title: string;
  tagline: string | null;
  description: string;
  category: string;
  platforms: string[];
  release_status: "in_development" | "alpha" | "beta" | "released";
  cover_image_url: string | null;
  screenshots: string[];
  play_url: string | null;
  approval_status: VerificationStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Organization {
  id: string;
  owner_id: string;
  slug: string;
  name: string;
  description: string;
  org_type: "esports_org" | "gaming_club" | "university_club" | "sponsor" | "developer_collective";
  city: string | null;
  logo_url: string | null;
  banner_url: string | null;
  website_url: string | null;
  contact_email: string | null;
  verification_status: VerificationStatus;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Community {
  id: string;
  creator_id: string;
  organization_id: string | null;
  slug: string;
  name: string;
  description: string;
  focus_game: string | null;
  city: string | null;
  is_public: boolean;
  cover_image_url: string | null;
  moderation_status: "active" | "flagged" | "suspended";
  created_at: string;
  updated_at: string;
}

export interface Team {
  id: string;
  organization_id: string | null;
  captain_id: string;
  name: string;
  tag: string;
  game_title: string;
  logo_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Tournament {
  id: string;
  organizer_id: string;
  organization_id: string | null;
  zone_id: string | null;
  slug: string;
  title: string;
  description: string;
  banner_url: string | null;
  game_title: string;
  format: "online" | "physical" | "hybrid";
  competition_type: "solo" | "team";
  bracket_format: "single_elimination" | "double_elimination" | "round_robin" | "swiss" | "custom";
  location: string | null;
  city: string | null;
  start_date: string;
  end_date: string | null;
  registration_deadline: string | null;
  participant_limit: number | null;
  rules: string | null;
  prize_info: string | null;
  status: EventStatus;
  created_at: string;
  updated_at: string;
}

export interface TournamentRegistration {
  id: string;
  tournament_id: string;
  participant_id: string;
  team_id: string | null;
  status: "pending" | "approved" | "rejected" | "withdrawn";
  seed: number | null;
  notes: string | null;
  registered_at: string;
}

export interface TournamentMatch {
  id: string;
  tournament_id: string;
  round_number: number;
  match_label: string;
  participant_a_name: string;
  participant_b_name: string;
  scheduled_at: string | null;
  score_a: number | null;
  score_b: number | null;
  winner_name: string | null;
  status: "scheduled" | "live" | "completed" | "cancelled";
  created_at: string;
  updated_at: string;
}

export interface GebetaEvent {
  id: string;
  organizer_id: string;
  community_id: string | null;
  organization_id: string | null;
  zone_id: string | null;
  slug: string;
  title: string;
  description: string;
  image_url: string | null;
  game_title: string | null;
  category: "tournament" | "meetup" | "workshop" | "watch_party" | "community_night";
  format: "online" | "physical";
  location: string | null;
  city: string | null;
  start_date: string;
  end_date: string | null;
  registration_deadline: string | null;
  participant_limit: number | null;
  status: EventStatus;
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  link_url: string | null;
  is_read: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface Report {
  id: string;
  reporter_id: string;
  target_type: "profile" | "gaming_zone" | "tournament" | "event" | "community" | "organization" | "game";
  target_id: string;
  reason: string;
  details: string | null;
  status: "open" | "in_review" | "resolved" | "dismissed";
  reviewed_by: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Announcement {
  id: string;
  author_id: string;
  scope: "platform" | "zone" | "organization" | "community" | "tournament";
  scope_id: string | null;
  title: string;
  body: string;
  is_pinned: boolean;
  published_at: string;
  created_at: string;
}
