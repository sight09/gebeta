"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import type { Notification } from "@/types/database";
import { formatDateTime } from "@/lib/utils";

export function NotificationList({ initialItems }: { initialItems: Notification[] }) {
  const [items, setItems] = useState(initialItems);

  async function markAllRead() {
    const res = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mark_all: true }),
    });
    if (res.ok) {
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    }
  }

  async function markOneRead(id: string) {
    const res = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-gebeta-muted">
          {items.filter((i) => !i.is_read).length} unread
        </span>
        {items.some((i) => !i.is_read) && (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gebeta-border px-3 py-1.5 text-xs text-gebeta-gold hover:border-gebeta-gold"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {items.length > 0 ? (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`rounded-xl border p-4 transition-colors ${
                n.is_read
                  ? "border-gebeta-border bg-gebeta-charcoal/60"
                  : "border-gebeta-gold/50 bg-gebeta-charcoal"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-gebeta-gold" />
                    <h3 className="text-sm font-semibold text-white">{n.title}</h3>
                    {!n.is_read && (
                      <span className="h-2 w-2 rounded-full bg-gebeta-gold" />
                    )}
                  </div>
                  <p className="text-xs text-gray-300">{n.message}</p>
                  <p className="text-[11px] text-gebeta-muted">
                    {formatDateTime(n.created_at)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {n.link_url && (
                    <Link
                      href={n.link_url}
                      onClick={() => !n.is_read && markOneRead(n.id)}
                      className="rounded-lg bg-gebeta-gold/15 px-3 py-1 text-xs font-semibold text-gebeta-gold-light hover:bg-gebeta-gold/25"
                    >
                      Open
                    </Link>
                  )}
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={() => markOneRead(n.id)}
                      className="rounded-lg border border-gebeta-border px-2.5 py-1 text-xs text-gebeta-muted hover:text-white"
                    >
                      Dismiss
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-gebeta-border bg-gebeta-charcoal/50 p-10 text-center text-sm text-gebeta-muted">
          No notifications yet.
        </div>
      )}
    </div>
  );
}
