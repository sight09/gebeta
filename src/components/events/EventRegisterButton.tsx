"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarCheck } from "lucide-react";

export function EventRegisterButton({
  eventId,
  isOpen,
  isLoggedIn,
  alreadyRegistered,
}: {
  eventId: string;
  isOpen: boolean;
  isLoggedIn: boolean;
  alreadyRegistered: boolean;
}) {
  const [registered, setRegistered] = useState(alreadyRegistered);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isLoggedIn) {
    return (
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 rounded-lg bg-gebeta-gold px-3.5 py-2 text-xs font-semibold text-gebeta-black"
      >
        Login to RSVP
      </Link>
    );
  }

  if (registered) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-ethiopia-green/40 bg-ethiopia-green/15 px-3 py-1.5 text-xs font-medium text-emerald-300">
        <CalendarCheck className="h-3.5 w-3.5" />
        Registered
      </span>
    );
  }

  if (!isOpen) return null;

  async function onRegister() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/events/${eventId}/register`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) setError(data.error ?? "Unable to register.");
      else setRegistered(true);
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={onRegister}
        disabled={loading}
        className="inline-flex items-center gap-1.5 rounded-lg bg-gebeta-gold px-3.5 py-2 text-xs font-semibold text-gebeta-black hover:bg-gebeta-gold-light disabled:opacity-50"
      >
        {loading ? "Registering..." : "Register for Event"}
      </button>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
