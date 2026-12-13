"use client";

import { useState } from "react";
import Link from "next/link";
import { Trophy } from "lucide-react";

export function TournamentRegisterButton({
  tournamentId,
  isOpen,
  isLoggedIn,
  alreadyRegistered,
}: {
  tournamentId: string;
  isOpen: boolean;
  isLoggedIn: boolean;
  alreadyRegistered: boolean;
}) {
  const [registered, setRegistered] = useState(alreadyRegistered);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (!isLoggedIn) {
    return (
      <Link
        href="/login"
        className="inline-flex items-center gap-2 rounded-lg bg-gebeta-gold px-5 py-2.5 text-sm font-semibold text-gebeta-black hover:bg-gebeta-gold-light"
      >
        <Trophy className="h-4 w-4" />
        <span>Login to Register</span>
      </Link>
    );
  }

  if (registered) {
    return (
      <div className="inline-flex items-center gap-2 rounded-lg border border-ethiopia-green/40 bg-ethiopia-green/15 px-4 py-2 text-xs font-semibold text-emerald-300">
        Registration Submitted
      </div>
    );
  }

  if (!isOpen) {
    return (
      <span className="inline-block rounded-lg border border-gebeta-border bg-gebeta-black px-4 py-2 text-xs text-gebeta-muted">
        Registration Closed
      </span>
    );
  }

  async function handleRegister() {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/tournaments/${tournamentId}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error ?? "Unable to register.");
      } else {
        setRegistered(true);
      }
    } catch {
      setMessage("Network error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleRegister}
        disabled={loading}
        className="inline-flex items-center gap-2 rounded-lg bg-gebeta-gold px-5 py-2.5 text-sm font-semibold text-gebeta-black hover:bg-gebeta-gold-light disabled:opacity-50"
      >
        <Trophy className="h-4 w-4" />
        <span>{loading ? "Submitting..." : "Register for Tournament"}</span>
      </button>
      {message && <p className="text-xs text-red-400">{message}</p>}
    </div>
  );
}
