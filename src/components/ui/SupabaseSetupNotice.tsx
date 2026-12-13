import Link from "next/link";
import { Database, AlertTriangle } from "lucide-react";

export function SupabaseSetupNotice() {
  return (
    <div className="mx-auto max-w-4xl rounded-xl border border-gebeta-gold/40 bg-gebeta-charcoal p-5 text-sm text-gray-200">
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-gebeta-gold/15 p-2 text-gebeta-gold">
          <Database className="h-5 w-5" />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 font-semibold text-gebeta-gold-light">
            <AlertTriangle className="h-4 w-4" />
            <span>Database & Authentication Not Yet Connected</span>
          </div>
          <p className="text-gebeta-muted leading-relaxed">
            GEBETA is running without fabricated data. To enable live authentication, database
            queries, bookings, and dashboards, add{" "}
            <code className="rounded bg-gebeta-black px-1.5 py-0.5 text-xs text-gebeta-gold-light">
              NEXT_PUBLIC_SUPABASE_URL
            </code>{" "}
            and{" "}
            <code className="rounded bg-gebeta-black px-1.5 py-0.5 text-xs text-gebeta-gold-light">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>{" "}
            to <code className="rounded bg-gebeta-black px-1.5 py-0.5 text-xs">.env.local</code>{" "}
            and run the migrations in{" "}
            <code className="rounded bg-gebeta-black px-1.5 py-0.5 text-xs">supabase/migrations/</code>.
          </p>
          <p className="text-xs text-gebeta-muted">
            See{" "}
            <Link href="/about" className="text-gebeta-gold hover:underline">
              platform documentation
            </Link>{" "}
            or <code className="text-gray-300">README.md</code> for setup instructions.
          </p>
        </div>
      </div>
    </div>
  );
}
