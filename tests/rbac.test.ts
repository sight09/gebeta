import { describe, expect, it } from "vitest";
import {
  canAccessRoleDashboard,
  canTransitionBookingStatus,
  getDashboardPathForRole,
} from "@/lib/auth/rbac";

describe("RBAC and Role Dashboard Routing", () => {
  it("maps each role to its dedicated dashboard", () => {
    expect(getDashboardPathForRole("gamer")).toBe("/dashboard/gamer");
    expect(getDashboardPathForRole("zone_owner")).toBe("/dashboard/owner");
    expect(getDashboardPathForRole("org_rep")).toBe("/dashboard/organization");
    expect(getDashboardPathForRole("tournament_organizer")).toBe("/dashboard/organizer");
    expect(getDashboardPathForRole("admin")).toBe("/dashboard/admin");
  });

  it("enforces role permissions and grants admin cross-dashboard access", () => {
    expect(canAccessRoleDashboard("gamer", ["zone_owner"])).toBe(false);
    expect(canAccessRoleDashboard("zone_owner", ["admin"])).toBe(false);
    expect(canAccessRoleDashboard("zone_owner", ["zone_owner", "admin"])).toBe(true);
    expect(canAccessRoleDashboard("admin", ["zone_owner"])).toBe(true);
  });
});

describe("Booking Status State Machine", () => {
  it("allows owner to accept or reject a pending booking", () => {
    expect(canTransitionBookingStatus("pending", "accepted", "owner")).toBe(true);
    expect(canTransitionBookingStatus("pending", "rejected", "owner")).toBe(true);
  });

  it("prevents gamer from accepting or rejecting their own booking", () => {
    expect(canTransitionBookingStatus("pending", "accepted", "gamer")).toBe(false);
    expect(canTransitionBookingStatus("pending", "rejected", "gamer")).toBe(false);
    expect(canTransitionBookingStatus("pending", "completed", "gamer")).toBe(false);
  });

  it("allows gamer to cancel pending or accepted bookings", () => {
    expect(canTransitionBookingStatus("pending", "cancelled", "gamer")).toBe(true);
    expect(canTransitionBookingStatus("accepted", "cancelled", "gamer")).toBe(true);
  });

  it("blocks transitions out of terminal booking statuses for non-admins", () => {
    expect(canTransitionBookingStatus("rejected", "accepted", "owner")).toBe(false);
    expect(canTransitionBookingStatus("cancelled", "accepted", "owner")).toBe(false);
    expect(canTransitionBookingStatus("completed", "cancelled", "gamer")).toBe(false);
  });
});
