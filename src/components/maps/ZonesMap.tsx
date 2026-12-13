"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export interface MapZonePoint {
  id: string;
  slug: string;
  name: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  verification_status: string;
}

interface ZonesMapProps {
  zones: MapZonePoint[];
  center?: [number, number];
  zoom?: number;
  heightClass?: string;
}

export default function ZonesMap({
  zones,
  center = [9.0192, 38.7525], // Addis Ababa default center
  zoom = 12,
  heightClass = "h-80",
}: ZonesMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const firstWithCoords = zones[0];
    const initialCenter: [number, number] = firstWithCoords
      ? [firstWithCoords.latitude, firstWithCoords.longitude]
      : center;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: zones.length === 1 ? 15 : zoom,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    zones.forEach((z) => {
      const marker = L.circleMarker([z.latitude, z.longitude], {
        radius: 9,
        fillColor: z.verification_status === "verified" ? "#D4AF37" : "#9CA3AF",
        color: "#090A0D",
        weight: 2,
        opacity: 1,
        fillOpacity: 0.95,
      }).addTo(map);

      const popupEl = document.createElement("div");
      popupEl.style.color = "#111827";
      popupEl.style.minWidth = "160px";

      const title = document.createElement("strong");
      title.textContent = z.name;
      popupEl.appendChild(title);

      const sub = document.createElement("div");
      sub.style.fontSize = "12px";
      sub.style.marginTop = "2px";
      sub.textContent = `${z.city} — ${z.address}`;
      popupEl.appendChild(sub);

      const link = document.createElement("a");
      link.href = `/zones/${encodeURIComponent(z.slug)}`;
      link.textContent = "View facility";
      link.style.display = "inline-block";
      link.style.marginTop = "6px";
      link.style.fontSize = "12px";
      link.style.fontWeight = "600";
      link.style.color = "#9E7E1E";
      popupEl.appendChild(link);

      marker.bindPopup(popupEl);
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [zones, center, zoom]);

  return (
    <div
      ref={containerRef}
      className={`w-full rounded-xl border border-gebeta-border overflow-hidden z-0 ${heightClass}`}
      aria-label="OpenStreetMap view of gaming zones"
    />
  );
}
