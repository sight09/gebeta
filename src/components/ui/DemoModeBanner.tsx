"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical, RotateCcw } from "lucide-react";

export function DemoModeBanner() {
  const router = useRouter();
  const [resetting, setResetting] = useState(false);

  async function handleReset() {
    setResetting(true);
    try {
      await fetch("/api/demo/reset", { method: "POST" });
      router.refresh();
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="border-b border-gebeta-gold/40 bg-gebeta-gold/15 px-4 py-2 text-xs text-gebeta-gold-light">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-3.5 w-3.5 shrink-0 text-gebeta-gold" />
          <span>
            <strong>Demo Mode</strong> — Showing sample records &amp; quick-login.
            Set <code className="text-gebeta-gold">GEBETA_DEMO_MODE=false</code> to
            switch to live Supabase only.
          </span>
        </div>
        <button
          type="button"
          onClick={handleReset}
          disabled={resetting}
          className="inline-flex items-center gap-1 rounded border border-gebeta-gold/40 bg-gebeta-black/60 px-2.5 py-0.5 text-[11px] font-medium text-gebeta-gold-light hover:bg-gebeta-black"
        >
          <RotateCcw className="h-3 w-3" />
          <span>{resetting ? "Resetting..." : "Reset Sample Data"}</span>
        </button>
      </div>
    </div>
  );
}
