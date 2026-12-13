import type { BookingStatus, UserRole } from "@/types/database";

export const ROLE_LABELS: Record<UserRole, string> = {
  gamer: "Gamer",
  zone_owner: "Gaming Zone Owner",
  org_rep: "Organization Representative",
  tournament_organizer: "Tournament Organizer",
  admin: "Administrator",
};

export const ROLE_DASHBOARD_PATHS: Record<UserRole, string> = {
  gamer: "/dashboard/gamer",
  zone_owner: "/dashboard/owner",
  org_rep: "/dashboard/organization",
  tournament_organizer: "/dashboard/organizer",
  admin: "/dashboard/admin",
};

export function getDashboardPathForRole(role: UserRole | null | undefined): string {
  if (!role) return "/dashboard/gamer";
  return ROLE_DASHBOARD_PATHS[role] ?? "/dashboard/gamer";
}

export function canAccessRoleDashboard(
  userRole: UserRole,
  requiredRoles: UserRole[]
): boolean {
  if (userRole === "admin") return true;
  return requiredRoles.includes(userRole);
}

export const ALLOWED_BOOKING_TRANSITIONS: Record<
  BookingStatus,
  { owner: BookingStatus[]; gamer: BookingStatus[] }
> = {
  pending: {
    owner: ["accepted", "rejected"],
    gamer: ["cancelled"],
  },
  accepted: {
    owner: ["completed", "cancelled"],
    gamer: ["cancelled"],
  },
  rejected: {
    owner: [],
    gamer: [],
  },
  cancelled: {
    owner: [],
    gamer: [],
  },
  completed: {
    owner: [],
    gamer: [],
  },
};

export function canTransitionBookingStatus(
  from: BookingStatus,
  to: BookingStatus,
  actor: "owner" | "gamer" | "admin"
): boolean {
  if (actor === "admin") return from !== to;
  return ALLOWED_BOOKING_TRANSITIONS[from][actor].includes(to);
}
