"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";

const PLATFORMS = ["PC", "Android", "iOS", "Web", "PlayStation", "Xbox"];

export function SubmitGameForm({ isLoggedIn }: { isLoggedIn: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [category, setCategory] = useState("Action");
  const [releaseStatus, setReleaseStatus] = useState("in_development");
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(["PC"]);
  const [description, setDescription] = useState("");
  const [playUrl, setPlayUrl] = useState("");
  const [devName, setDevName] = useState("");
  const [devCity, setDevCity] = useState("Addis Ababa");
  const [devWebsite, setDevWebsite] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isLoggedIn) return null;

  function togglePlatform(p: string) {
    setSelectedPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          developer_name: devName,
          developer_city: devCity,
          developer_website: devWebsite,
          title,
          tagline,
          description,
          category,
          platforms: selectedPlatforms,
          release_status: releaseStatus,
          play_url: playUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to submit game.");
      } else {
        setSuccess("Submitted! An administrator will review your game listing before publication.");
        setTitle("");
        setTagline("");
        setDescription("");
        setPlayUrl("");
        router.refresh();
      }
    } catch {
      setError("Network error while submitting.");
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
        <span>Submit Ethiopian Game</span>
      </button>

      {open && (
        <form
          onSubmit={onSubmit}
          className="mt-4 rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-4"
        >
          <h3 className="font-display text-lg font-bold text-white">
            Submit a Locally Developed Game
          </h3>

          <div className="grid gap-3 sm:grid-cols-3">
            <input
              required
              value={devName}
              onChange={(e) => setDevName(e.target.value)}
              placeholder="Studio / Developer name"
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
            />
            <input
              value={devCity}
              onChange={(e) => setDevCity(e.target.value)}
              placeholder="Developer city"
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
            />
            <input
              value={devWebsite}
              onChange={(e) => setDevWebsite(e.target.value)}
              placeholder="Developer website (https://...)"
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Game title"
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
            />
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category (Action, Strategy, RPG...)"
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
            />
            <select
              value={releaseStatus}
              onChange={(e) => setReleaseStatus(e.target.value)}
              className="rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
            >
              <option value="in_development">In Development</option>
              <option value="alpha">Alpha</option>
              <option value="beta">Beta</option>
              <option value="released">Released</option>
            </select>
          </div>

          <input
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Short one-line tagline"
            className="w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
          />

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-gray-300">Platforms</span>
            <div className="flex flex-wrap gap-2">
              {PLATFORMS.map((p) => {
                const active = selectedPlatforms.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => togglePlatform(p)}
                    className={`rounded-lg border px-3 py-1 text-xs ${
                      active
                        ? "border-gebeta-gold bg-gebeta-gold/20 text-gebeta-gold-light"
                        : "border-gebeta-border bg-gebeta-black text-gebeta-muted"
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe gameplay, story, and development progress..."
            className="w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
          />

          <input
            value={playUrl}
            onChange={(e) => setPlayUrl(e.target.value)}
            placeholder="Playable demo / store link (optional https://...)"
            className="w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
          />

          {error && <p className="text-xs text-red-400">{error}</p>}
          {success && <p className="text-xs text-emerald-300">{success}</p>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg border border-gebeta-border px-3 py-1.5 text-xs text-gray-300"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-gebeta-gold px-4 py-1.5 text-xs font-semibold text-gebeta-black"
            >
              {loading ? "Submitting..." : "Submit for Review"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
