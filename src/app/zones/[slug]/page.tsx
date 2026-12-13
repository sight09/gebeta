import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Clock,
  Gamepad2,
  Globe,
  Mail,
  MapPin,
  Monitor,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUserContext } from "@/lib/auth/rbac";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { readDemoStore } from "@/lib/demo/store";
import { isSafeHttpUrl } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ReportButton } from "@/components/ui/ReportModal";
import { ZonesMapClient } from "@/components/maps/ZonesMapClient";
import { BookingRequestForm } from "@/components/zones/BookingRequestForm";
import type {
  GamingZone,
  GamingZoneEquipment,
  GamingZoneGame,
  GamingZoneImage,
} from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ZoneDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const authCtx = await getCurrentUserContext();

  let typedZone: (GamingZone & {
    profiles?: { username: string; display_name: string } | null;
    gaming_zone_games?: GamingZoneGame[];
    gaming_zone_equipment?: GamingZoneEquipment[];
    gaming_zone_images?: GamingZoneImage[];
  }) | null = null;

  if (isDemoModeEnabled()) {
    const store = readDemoStore();
    const found = store.zones.find((z) => z.slug === slug);
    if (!found) notFound();
    const owner = store.profiles.find((p) => p.id === found.owner_id);
    typedZone = {
      ...found,
      profiles: owner ? { username: owner.username, display_name: owner.display_name } : null,
      gaming_zone_games: store.zoneGames.filter((g) => g.zone_id === found.id),
      gaming_zone_equipment: store.zoneEquipment.filter((e) => e.zone_id === found.id),
      gaming_zone_images: store.zoneImages.filter((i) => i.zone_id === found.id),
    };
  } else {
    const supabase = await createServerSupabaseClient();
    if (!supabase) notFound();

    const { data: zone } = await supabase
      .from("gaming_zones")
      .select(
        "*, profiles!gaming_zones_owner_id_fkey(username, display_name), gaming_zone_games(*), gaming_zone_equipment(*), gaming_zone_images(*)"
      )
      .eq("slug", slug)
      .single();

    if (!zone) notFound();

    typedZone = zone as GamingZone & {
      profiles?: { username: string; display_name: string } | null;
      gaming_zone_games?: GamingZoneGame[];
      gaming_zone_equipment?: GamingZoneEquipment[];
      gaming_zone_images?: GamingZoneImage[];
    };
  }

  const games = typedZone.gaming_zone_games ?? [];
  const equipment = typedZone.gaming_zone_equipment ?? [];
  const images = typedZone.gaming_zone_images ?? [];
  const equipmentOptions = equipment.map((e) => `${e.equipment_type} — ${e.name}`);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/zones" className="text-xs text-gebeta-gold hover:underline">
          &larr; Back to Gaming Zones
        </Link>
        <ReportButton
          targetType="gaming_zone"
          targetId={typedZone.id}
          targetName={typedZone.name}
        />
      </div>

      {/* Header */}
      <div className="rounded-2xl border border-gebeta-border bg-gebeta-charcoal p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusBadge status={typedZone.verification_status} />
              {typedZone.pricing_verified && (
                <span className="inline-flex items-center gap-1 rounded-full border border-gebeta-gold/40 bg-gebeta-gold/10 px-2.5 py-0.5 text-xs text-gebeta-gold-light">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Pricing Verified
                </span>
              )}
            </div>
            <h1 className="font-display text-3xl font-extrabold text-white">
              {typedZone.name}
            </h1>
            <p className="inline-flex items-center gap-1.5 text-sm text-gray-300">
              <MapPin className="h-4 w-4 text-gebeta-gold" />
              {typedZone.address}, {typedZone.city}
              {typedZone.subcity_area ? ` (${typedZone.subcity_area})` : ""}
            </p>
          </div>

          {typedZone.profiles && (
            <div className="rounded-xl border border-gebeta-border bg-gebeta-black px-4 py-3 text-xs">
              <div className="text-gebeta-muted">Facility Owner</div>
              <Link
                href={`/gamers/${typedZone.profiles.username}`}
                className="font-semibold text-gebeta-gold-light hover:underline"
              >
                {typedZone.profiles.display_name} (@{typedZone.profiles.username})
              </Link>
            </div>
          )}
        </div>

        <p className="mt-5 text-sm text-gray-300 leading-relaxed whitespace-pre-line">
          {typedZone.description}
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left details */}
        <div className="lg:col-span-7 space-y-8">
          {/* Photos */}
          {images.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-bold text-white">Photos</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {images.map((img) =>
                  isSafeHttpUrl(img.image_url) ? (
                    <div
                      key={img.id}
                      className="overflow-hidden rounded-xl border border-gebeta-border bg-gebeta-charcoal"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.image_url}
                        alt={img.caption ?? typedZone.name}
                        loading="lazy"
                        className="h-48 w-full object-cover"
                      />
                      {img.caption && (
                        <p className="px-3 py-2 text-xs text-gebeta-muted">
                          {img.caption}
                        </p>
                      )}
                    </div>
                  ) : null
                )}
              </div>
            </section>
          )}

          {/* Hardware & Pricing */}
          <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
                <Monitor className="h-5 w-5 text-gebeta-gold" />
                Available Hardware &amp; Pricing
              </h2>
            </div>

            {typedZone.pricing_summary && (
              <div className="rounded-lg border border-gebeta-border bg-gebeta-black p-3.5 text-xs text-gray-200">
                <span className="font-semibold text-gebeta-gold">Pricing info: </span>
                {typedZone.pricing_summary}
                {!typedZone.pricing_verified && (
                  <span className="ml-2 text-gebeta-muted">
                    (Supplied by owner — confirm before playing)
                  </span>
                )}
              </div>
            )}

            {equipment.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {equipment.map((eq) => (
                  <div
                    key={eq.id}
                    className="rounded-lg border border-gebeta-border bg-gebeta-black p-3.5 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">{eq.name}</span>
                      <span className="rounded bg-gebeta-surface px-2 py-0.5 text-[11px] text-gebeta-gold">
                        {eq.equipment_type}
                      </span>
                    </div>
                    {eq.specs && <p className="text-gebeta-muted">{eq.specs}</p>}
                    <div className="flex items-center justify-between pt-1 text-gray-300">
                      <span>
                        {eq.quantity !== null ? `Units: ${eq.quantity}` : "Units: Ask owner"}
                      </span>
                      <span>
                        {eq.hourly_rate_etb !== null
                          ? `${eq.hourly_rate_etb} ETB/hr`
                          : "Rate: Ask owner"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gebeta-muted">
                No hardware list added by the facility owner yet.
              </p>
            )}
          </section>

          {/* Games Available */}
          <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <Gamepad2 className="h-5 w-5 text-gebeta-gold" />
              Games Available
            </h2>
            {games.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {games.map((g) => (
                  <span
                    key={g.id}
                    className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-1.5 text-xs text-gray-200"
                  >
                    {g.game_title}{" "}
                    <span className="text-gebeta-gold">({g.platform})</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gebeta-muted">
                No game catalog listed yet.
              </p>
            )}
          </section>

          {/* Map */}
          {typedZone.latitude !== null && typedZone.longitude !== null && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-bold text-white">Location Map</h2>
              <ZonesMapClient
                zones={[
                  {
                    id: typedZone.id,
                    slug: typedZone.slug,
                    name: typedZone.name,
                    city: typedZone.city,
                    address: typedZone.address,
                    latitude: typedZone.latitude,
                    longitude: typedZone.longitude,
                    verification_status: typedZone.verification_status,
                  },
                ]}
                heightClass="h-64"
              />
            </section>
          )}
        </div>

        {/* Right sidebar: Booking + Hours + Contact */}
        <div className="lg:col-span-5 space-y-6">
          {typedZone.verification_status === "verified" ? (
            <BookingRequestForm
              zoneId={typedZone.id}
              zoneName={typedZone.name}
              equipmentOptions={equipmentOptions}
              isLoggedIn={Boolean(authCtx)}
              isOwner={authCtx?.userId === typedZone.owner_id}
            />
          ) : (
            <div className="rounded-xl border border-ethiopia-yellow/40 bg-gebeta-charcoal p-5 text-xs text-yellow-200">
              This gaming zone is pending administrator verification. Booking requests
              will open once verified.
            </div>
          )}

          {/* Operating Hours */}
          <div className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-3">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
              <Clock className="h-4 w-4 text-gebeta-gold" />
              Operating Hours
            </h3>
            {Object.keys(typedZone.operating_hours ?? {}).length > 0 ? (
              <dl className="space-y-1.5 text-xs">
                {Object.entries(typedZone.operating_hours).map(([day, hours]) => (
                  <div
                    key={day}
                    className="flex justify-between border-b border-gebeta-border/50 pb-1"
                  >
                    <dt className="capitalize text-gebeta-muted">
                      {day.replace(/_/g, " ")}
                    </dt>
                    <dd className="text-gray-200">{hours}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-xs text-gebeta-muted">Hours not specified yet.</p>
            )}
          </div>

          {/* Contact */}
          <div className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-2.5 text-xs">
            <h3 className="font-display text-base font-bold text-white">
              Contact Facility
            </h3>
            {typedZone.contact_phone && (
              <p className="flex items-center gap-2 text-gray-200">
                <Phone className="h-3.5 w-3.5 text-gebeta-gold" />
                <span>{typedZone.contact_phone}</span>
              </p>
            )}
            {typedZone.contact_email && (
              <p className="flex items-center gap-2 text-gray-200">
                <Mail className="h-3.5 w-3.5 text-gebeta-gold" />
                <span>{typedZone.contact_email}</span>
              </p>
            )}
            {isSafeHttpUrl(typedZone.website_url) && (
              <p className="flex items-center gap-2 text-gray-200">
                <Globe className="h-3.5 w-3.5 text-gebeta-gold" />
                <a
                  href={typedZone.website_url!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gebeta-gold hover:underline truncate"
                >
                  {typedZone.website_url}
                </a>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
