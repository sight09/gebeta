"use client";

import dynamic from "next/dynamic";
import type { MapZonePoint } from "./ZonesMap";

const ZonesMap = dynamic(() => import("./ZonesMap"), {
  ssr: false,
  loading: () => (
    <div className="h-80 w-full rounded-xl border border-gebeta-border bg-gebeta-charcoal flex items-center justify-center text-sm text-gebeta-muted">
      Loading OpenStreetMap...
    </div>
  ),
});

export function ZonesMapClient({
  zones,
  center,
  zoom,
  heightClass,
}: {
  zones: MapZonePoint[];
  center?: [number, number];
  zoom?: number;
  heightClass?: string;
}) {
  return (
    <ZonesMap
      zones={zones}
      center={center}
      zoom={zoom}
      heightClass={heightClass}
    />
  );
}
