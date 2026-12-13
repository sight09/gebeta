"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { ETHIOPIAN_CITIES } from "@/lib/utils";

export function CreateCommunityForm({ isLoggedIn }: { isLoggedIn: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [focusGame, setFocusGame] = useState("");
  const [city, setCity] = useState("Addis Ababa");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isLoggedIn) return null;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/communities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          focus_game: focusGame,
          city,
          is_public: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to create community.");
      } else {
        setOpen(false);
        setName("");
        setDescription("");
        setFocusGame("");
        router.refresh();
      }
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-gebeta-gold px-4 py-2 text-xs font-semibold text-gebeta-black hover:bg-gebeta-gold-light"
      >
        <Plus className="h-4 w-4" />
        <span>Create Community</span>
      </button>

      {open && (
        <form
          onSubmit={onSubmit}
          className="mt-4 rounded-xl border border-gebeta-border bg-gebeta-charcoal p-5 space-y-3"
        >
          <h3 className="font-display text-base font-bold text-white">
            Start a Gaming Community
          </h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Community name"
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
            />
            <input
              value={focusGame}
              onChange={(e) => setFocusGame(e.target.value)}
              placeholder="Focus game (e.g. Tekken 8)"
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
            />
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
            >
              {ETHIOPIAN_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your community, meetup goals, and guidelines..."
            className="w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
          />
          {error && <p className="text-xs text-red-400">{error}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg border border-gebeta-border px-3 py-1.5 text-xs text-gray-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-gebeta-gold px-4 py-1.5 text-xs font-semibold text-gebeta-black"
            >
              {loading ? "Creating..." : "Publish Community"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
