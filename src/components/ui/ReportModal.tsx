"use client";

import { useState } from "react";
import { Flag, X } from "lucide-react";

interface ReportModalProps {
  targetType:
    | "profile"
    | "gaming_zone"
    | "tournament"
    | "event"
    | "community"
    | "organization"
    | "game";
  targetId: string;
  targetName: string;
}

export function ReportButton({ targetType, targetId, targetName }: ReportModalProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target_type: targetType,
          target_id: targetId,
          reason,
          details,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ ok: false, text: data.error ?? "Unable to submit report." });
      } else {
        setMessage({ ok: true, text: "Report submitted to GEBETA moderation." });
        setReason("");
        setDetails("");
      }
    } catch {
      setMessage({ ok: false, text: "Network error while sending report." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-gebeta-border px-3 py-1.5 text-xs text-gebeta-muted hover:border-red-500/40 hover:text-red-300 transition-colors"
      >
        <Flag className="h-3.5 w-3.5" />
        <span>Report</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Report ${targetName}`}
        >
          <div className="w-full max-w-md rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">
                Report {targetName}
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-gebeta-muted hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={submitReport} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-300">
                  Reason
                </label>
                <select
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
                >
                  <option value="">Select a reason</option>
                  <option value="Inaccurate information">Inaccurate information</option>
                  <option value="Safety or minor protection concern">
                    Safety or minor protection concern
                  </option>
                  <option value="Spam or impersonation">Spam or impersonation</option>
                  <option value="Harassment or abuse">Harassment or abuse</option>
                  <option value="Other policy violation">Other policy violation</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-300">
                  Details (optional)
                </label>
                <textarea
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Provide specific context for our moderation team..."
                  className="mt-1 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
                />
              </div>

              {message && (
                <p
                  className={`text-xs rounded-lg p-2.5 ${
                    message.ok
                      ? "bg-ethiopia-green/15 text-emerald-300"
                      : "bg-ethiopia-red/15 text-red-300"
                  }`}
                >
                  {message.text}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg border border-gebeta-border px-4 py-2 text-xs font-medium text-gray-300 hover:text-white"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-lg bg-gebeta-gold px-4 py-2 text-xs font-semibold text-gebeta-black hover:bg-gebeta-gold-light disabled:opacity-50"
                >
                  {loading ? "Submitting..." : "Submit Report"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
