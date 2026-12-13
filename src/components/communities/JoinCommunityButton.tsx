"use client";

import { useState } from "react";
import Link from "next/link";
import { Users } from "lucide-react";

export function JoinCommunityButton({
  communityId,
  initialJoined,
  isLoggedIn,
}: {
  communityId: string;
  initialJoined: boolean;
  isLoggedIn: boolean;
}) {
  const [joined, setJoined] = useState(initialJoined);
  const [loading, setLoading] = useState(false);

  if (!isLoggedIn) {
    return (
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 rounded-lg bg-gebeta-gold px-4 py-2 text-xs font-semibold text-gebeta-black"
      >
        Login to Join
      </Link>
    );
  }

  async function toggle() {
    setLoading(true);
    try {
      const res = await fetch(`/api/communities/${communityId}/join`, {
        method: joined ? "DELETE" : "POST",
      });
      if (res.ok) setJoined((prev) => !prev);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={loading}
      className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
        joined
          ? "border border-gebeta-gold/50 bg-gebeta-black text-gebeta-gold-light"
          : "bg-gebeta-gold text-gebeta-black hover:bg-gebeta-gold-light"
      }`}
    >
      <Users className="h-3.5 w-3.5" />
      <span>{joined ? "Joined (Leave)" : "Join Community"}</span>
    </button>
  );
}
