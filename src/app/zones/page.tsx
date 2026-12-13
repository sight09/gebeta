import Link from "next/link";
import { MapPin, Monitor, Search, Gamepad2 } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { readDemoStore } from "@/lib/demo/store";
import { ETHIOPIAN_CITIES, EQUIPMENT_TYPES } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SupabaseSetupNotice } from "@/components/ui/SupabaseSetupNotice";
import { ZonesMapClient } from "@/components/maps/ZonesMapClient";
import type { GamingZone, GamingZoneEquipment, GamingZoneGame } from "@/types/database";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Gaming Zones",
};

type ZoneWithRelations = GamingZone & {
  gaming_zone_games?: GamingZoneGame[];
  gaming_zone_equipment?: GamingZoneEquipment[];
};

export default async function ZonesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; city?: string; game?: string; equipment?: string; page?: string }>;
}) {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const city = params.city?.trim() ?? "";
  const gameFilter = params.game?.trim() ?? "";
  const equipmentFilter = params.equipment?.trim() ?? "";
  const page = Math.max(1, Number(params.page ?? "1"));
  const pageSize = 12;

  const demoMode = isDemoModeEnabled();
  const configured = isSupabaseConfigured();
  let zones: ZoneWithRelations[] = [];

  if (demoMode) {
    const store = readDemoStore();
    zones = store.zones
      .filter((z) => z.verification_status === "verified" && z.is_active)
      .map((z) => ({
        ...z,
        gaming_zone_games: store.zoneGames.filter((g) => g.zone_id === z.id),
        gaming_zone_equipment: store.zoneEquipment.filter((e) => e.zone_id === z.id),
      }));

    if (city) {
      const cf = city.toLowerCase();
      zones = zones.filter((z) => z.city.toLowerCase().includes(cf));
    }
    if (q) {
      const qf = q.toLowerCase();
      zones = zones.filter(
        (z) =>
          z.name.toLowerCase().includes(qf) ||
          z.description.toLowerCase().includes(qf) ||
          z.address.toLowerCase().includes(qf)
      );
    }
    if (gameFilter) {
      const gf = gameFilter.toLowerCase();
      zones = zones.filter((z) =>
        z.gaming_zone_games?.some((g) => g.game_title.toLowerCase().includes(gf))
      );
    }
    if (equipmentFilter) {
      const ef = equipmentFilter.toLowerCase();
      zones = zones.filter((z) =>
        z.gaming_zone_equipment?.some((eq) =>
          eq.equipment_type.toLowerCase().includes(ef)
        )
      );
    }
  } else if (configured) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      let query = supabase
        .from("gaming_zones")
        .select("*, gaming_zone_games(*), gaming_zone_equipment(*)")
        .eq("verification_status", "verified")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (city) {
        query = query.ilike("city", `%${city}%`);
      }
      if (q) {
        query = query.or(`name.ilike.%${q}%,description.ilike.%${q}%,address.ilike.%${q}%`);
      }

      const { data } = await query;
      zones = (data as ZoneWithRelations[]) ?? [];

      if (gameFilter) {
        const gf = gameFilter.toLowerCase();
        zones = zones.filter((z) =>
          z.gaming_zone_games?.some((g) => g.game_title.toLowerCase().includes(gf))
        );
      }

      if (equipmentFilter) {
        const ef = equipmentFilter.toLowerCase();
        zones = zones.filter((z) =>
          z.gaming_zone_equipment?.some((eq) =>
            eq.equipment_type.toLowerCase().includes(ef)
          )
        );
      }
    }
  }

  const totalCount = zones.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const pagedZones = zones.slice((page - 1) * pageSize, page * pageSize);

  const mapPoints = pagedZones
    .filter((z) => z.latitude !== null && z.longitude !== null)
    .map((z) => ({
      id: z.id,
      slug: z.slug,
      name: z.name,
      city: z.city,
      address: z.address,
      latitude: z.latitude as number,
      longitude: z.longitude as number,
      verification_status: z.verification_status,
    }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Gaming Zone Discovery
          </h1>
          <p className="mt-1 text-sm text-gebeta-muted">
            Find verified PC lounges, console arenas, and VR gaming hubs across Ethiopia.
          </p>
        </div>
        <Link
          href="/dashboard/owner"
          className="rounded-lg border border-gebeta-gold/50 px-4 py-2 text-xs font-semibold text-gebeta-gold-light hover:bg-gebeta-surface"
        >
          List Your Gaming Zone
        </Link>
      </div>

      {!configured && !demoMode && <SupabaseSetupNotice />}

      {/* Search & Filters */}
      <form
        method="GET"
        action="/zones"
        className="grid gap-3 rounded-xl border border-gebeta-border bg-gebeta-charcoal p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gebeta-muted" />
          <input
            type="text"
            name="q"
            defaultValue={q}
            placeholder="Search by zone name or area..."
            className="w-full rounded-lg border border-gebeta-border bg-gebeta-black pl-9 pr-3 py-2 text-sm text-white placeholder-gray-500 focus:border-gebeta-gold focus:outline-none"
          />
        </div>

        <select
          name="city"
          defaultValue={city}
          className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
        >
          <option value="">All Cities</option>
          {ETHIOPIAN_CITIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          name="equipment"
          defaultValue={equipmentFilter}
          className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
        >
          <option value="">All Equipment</option>
          {EQUIPMENT_TYPES.map((eq) => (
            <option key={eq} value={eq}>
              {eq}
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <input
            type="text"
            name="game"
            defaultValue={gameFilter}
            placeholder="Game title..."
            className="w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-gebeta-gold focus:outline-none"
          />
          <button
            type="submit"
            className="shrink-0 rounded-lg bg-gebeta-gold px-4 py-2 text-sm font-semibold text-gebeta-black hover:bg-gebeta-gold-light"
          >
            Filter
          </button>
        </div>
      </form>

      {/* OpenStreetMap */}
      {mapPoints.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-gebeta-muted">
            Interactive Map (OpenStreetMap)
          </h2>
          <ZonesMapClient zones={mapPoints} />
        </div>
      )}

      {/* Results */}
      {pagedZones.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {pagedZones.map((zone) => {
            const eqTypes = Array.from(
              new Set(zone.gaming_zone_equipment?.map((e) => e.equipment_type) ?? [])
            );
            const gameCount = zone.gaming_zone_games?.length ?? 0;

            return (
              <Link
                key={zone.id}
                href={`/zones/${zone.slug}`}
                className="flex flex-col justify-between rounded-xl border border-gebeta-border bg-gebeta-charcoal p-5 hover:border-gebeta-gold/60 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-gebeta-gold">
                      <MapPin className="h-3.5 w-3.5" />
                      {zone.city}
                      {zone.subcity_area ? `, ${zone.subcity_area}` : ""}
                    </span>
                    <StatusBadge status={zone.verification_status} />
                  </div>

                  <h3 className="mt-3 font-display text-lg font-bold text-white">
                    {zone.name}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs text-gebeta-muted">
                    {zone.description}
                  </p>

                  {eqTypes.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {eqTypes.slice(0, 4).map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 rounded-md border border-gebeta-border bg-gebeta-black px-2 py-0.5 text-[11px] text-gray-300"
                        >
                          <Monitor className="h-3 w-3 text-gebeta-gold" />
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-gebeta-border flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 text-gebeta-muted">
                    <Gamepad2 className="h-3.5 w-3.5" />
                    {gameCount} listed {gameCount === 1 ? "game" : "games"}
                  </span>
                  <span className="font-semibold text-gebeta-gold">
                    View &amp; Book &rarr;
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-gebeta-border bg-gebeta-charcoal/50 p-10 text-center space-y-3">
          <p className="text-sm text-gray-200">
            No verified gaming zones match your current filters.
          </p>
          <p className="text-xs text-gebeta-muted">
            GEBETA displays only verified facilities submitted by gaming zone owners.
          </p>
          {(q || city || gameFilter || equipmentFilter) && (
            <Link
              href="/zones"
              className="inline-block rounded-lg border border-gebeta-border px-4 py-2 text-xs text-gebeta-gold hover:border-gebeta-gold"
            >
              Reset Filters
            </Link>
          )}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-4">
          {page > 1 && (
            <Link
              href={`/zones?page=${page - 1}&q=${encodeURIComponent(q)}&city=${encodeURIComponent(city)}`}
              className="rounded-lg border border-gebeta-border px-3.5 py-1.5 text-xs text-gray-200"
            >
              Previous
            </Link>
          )}
          <span className="text-xs text-gebeta-muted">
            Page {page} of {totalPages}
          </span>
          {page < totalPages && (
            <Link
              href={`/zones?page=${page + 1}&q=${encodeURIComponent(q)}&city=${encodeURIComponent(city)}`}
              className="rounded-lg border border-gebeta-border px-3.5 py-1.5 text-xs text-gray-200"
            >
              Next
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
