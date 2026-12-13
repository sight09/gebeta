import { requireRole } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { readDemoStore } from "@/lib/demo/store";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { OwnerDashboardClient } from "@/components/dashboard/OwnerDashboardClient";
import type { Booking, GamingZone } from "@/types/database";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Gaming Zone Owner Dashboard",
};

export default async function OwnerDashboardPage() {
  const ctx = await requireRole(["zone_owner", "admin"], "/dashboard/owner");

  let zones: GamingZone[] = [];
  let bookings: Array<
    Booking & {
      gaming_zones?: { name: string } | null;
      profiles?: { display_name: string; username: string } | null;
    }
  > = [];

  if (isDemoModeEnabled()) {
    const store = readDemoStore();
    zones = store.zones.filter((z) => z.owner_id === ctx.userId);
    const zoneIds = new Set(zones.map((z) => z.id));
    bookings = store.bookings
      .filter((b) => zoneIds.has(b.zone_id))
      .map((b) => {
        const z = store.zones.find((item) => item.id === b.zone_id);
        const gamer = store.profiles.find((p) => p.id === b.gamer_id);
        return {
          ...b,
          gaming_zones: z ? { name: z.name } : null,
          profiles: gamer
            ? { display_name: gamer.display_name, username: gamer.username }
            : null,
        };
      });
  } else {
    const supabase = await createServerSupabaseClient();
    const { data: zonesData } = supabase
      ? await supabase
          .from("gaming_zones")
          .select("*")
          .eq("owner_id", ctx.userId)
          .order("created_at", { ascending: false })
      : { data: [] };

    zones = (zonesData as GamingZone[]) ?? [];
    const zoneIds = zones.map((z) => z.id);

    const { data: bookingsData } =
      supabase && zoneIds.length > 0
        ? await supabase
            .from("bookings")
            .select("*, gaming_zones(name), profiles!bookings_gamer_id_fkey(display_name, username)")
            .in("zone_id", zoneIds)
            .order("created_at", { ascending: false })
        : { data: [] };

    bookings = (bookingsData ?? []) as typeof bookings;
  }

  return (
    <DashboardShell
      profile={ctx.profile}
      title="Gaming Zone Owner Dashboard"
      subtitle="Submit facilities, manage hardware & hours, and confirm gamer booking requests."
    >
      <OwnerDashboardClient userId={ctx.userId} zones={zones} bookings={bookings} />
    </DashboardShell>
  );
}
