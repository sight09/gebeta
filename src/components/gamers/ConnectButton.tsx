"use client";

import { useState } from "react";
import { UserPlus, UserCheck } from "lucide-react";

export function ConnectButton({
  targetProfileId,
  initialConnected,
  isLoggedIn,
}: {
  targetProfileId: string;
  initialConnected: boolean;
  isLoggedIn: boolean;
}) {
  const [connected, setConnected] = useState(initialConnected);
  const [loading, setLoading] = useState(false);

  async function toggle() {
    if (!isLoggedIn) return;
    setLoading(true);
    try {
      const res = await fetch("/api/connections", {
        method: connected ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ following_id: targetProfileId }),
      });
      if (res.ok) {
        setConnected((prev) => !prev);
      }
    } finally {
      setLoading(false);
    }
  }

  if (!isLoggedIn) return null;

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={loading}
      className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
        connected
          ? "border border-gebeta-gold/50 bg-gebeta-black text-gebeta-gold-light"
          : "bg-gebeta-gold text-gebeta-black hover:bg-gebeta-gold-light"
      }`}
    >
      {connected ? (
        <>
          <UserCheck className="h-3.5 w-3.5" />
          <span>Connected</span>
        </>
      ) : (
        <>
          <UserPlus className="h-3.5 w-3.5" />
          <span>Connect</span>
        </>
      )}
    </button>
  );
}
