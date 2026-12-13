import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function SuspendedPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-ethiopia-red/15 text-red-400">
        <ShieldAlert className="h-7 w-7" />
      </div>
      <h1 className="font-display text-2xl font-bold text-white">Account Suspended</h1>
      <p className="mt-3 text-sm text-gebeta-muted">
        Your GEBETA account is currently suspended by platform moderation. Contact support if
        you believe this was an error.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link
          href="/contact"
          className="rounded-lg bg-gebeta-gold px-4 py-2 text-sm font-semibold text-gebeta-black"
        >
          Contact Support
        </Link>
        <Link
          href="/"
          className="rounded-lg border border-gebeta-border px-4 py-2 text-sm text-gray-200"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}
