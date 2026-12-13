import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const ETHIOPIAN_CITIES = [
  "Addis Ababa",
  "Adama",
  "Bahir Dar",
  "Hawassa",
  "Mekelle",
  "Dire Dawa",
  "Gondar",
  "Jimma",
  "Bishoftu",
  "Arba Minch",
  "Dessie",
  "Harar",
] as const;

export const EQUIPMENT_TYPES = [
  "PC",
  "PlayStation 5",
  "PlayStation 4",
  "Xbox Series X",
  "Nintendo Switch",
  "VR",
  "Sim Racing",
  "Other",
] as const;

export const POPULAR_GAMES = [
  "EA Sports FC 25",
  "Tekken 8",
  "Counter-Strike 2",
  "Valorant",
  "Dota 2",
  "PUBG Mobile",
  "Call of Duty: Warzone",
  "Mortal Kombat 1",
  "Street Fighter 6",
  "Rocket League",
  "Mobile Legends",
  "Free Fire",
] as const;

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return base || "gebeta-item";
}

export function uniqueSlug(input: string): string {
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${slugify(input).slice(0, 48)}-${suffix}`;
}

export function isSafeHttpUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "TBA";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "TBA";
  return new Intl.DateTimeFormat("en-ET", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "TBA";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "TBA";
  return new Intl.DateTimeFormat("en-ET", {
    dateStyle: "medium",
  }).format(d);
}
