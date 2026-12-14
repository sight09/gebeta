import Link from "next/link";
import { Database, AlertTriangle } from "lucide-react";

export const metadata = {
  title: "Database Setup Required",
};

export default function SetupDatabasePage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-gebeta-gold/40 bg-gebeta-charcoal p-6 sm:p-8 space-y-5">
        <div className="flex items-start gap-3.5">
          <div className="rounded-xl bg-gebeta-gold/15 p-3 text-gebeta-gold">
            <Database className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ethiopia-yellow">
              <AlertTriangle className="h-4 w-4" />
              <span>Supabase Migrations Not Yet Applied</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-white">
              Finish Database Setup
            </h1>
          </div>
        </div>

        <p className="text-sm text-gray-300 leading-relaxed">
          Your Supabase connection and authentication are working, but the GEBETA
          PostgreSQL tables (such as{" "}
          <code className="rounded bg-gebeta-black px-1.5 py-0.5 text-gebeta-gold-light">
            public.profiles
          </code>{" "}
          and{" "}
          <code className="rounded bg-gebeta-black px-1.5 py-0.5 text-gebeta-gold-light">
            public.gaming_zones
          </code>
          ) do not exist yet in your Supabase project.
        </p>

        <ol className="list-decimal list-inside space-y-2 text-xs text-gray-200 rounded-xl border border-gebeta-border bg-gebeta-black p-4 leading-relaxed">
          <li>
            Open your <strong>Supabase Dashboard &rarr; SQL Editor</strong>.
          </li>
          <li>
            Run <code className="text-gebeta-gold-light">supabase/SETUP_ALL_IN_ONE.sql</code>{" "}
            (or run <code className="text-gebeta-gold-light">0001_initial_schema.sql</code>,{" "}
            <code className="text-gebeta-gold-light">0002_rls_policies.sql</code>, and{" "}
            <code className="text-gebeta-gold-light">0003_triggers_and_functions.sql</code>{" "}
            in order).
          </li>
          <li>
            Refresh your browser and open <code className="text-gebeta-gold-light">/dashboard</code>.
          </li>
        </ol>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href="/dashboard"
            className="rounded-xl bg-gebeta-gold px-5 py-2.5 text-xs font-bold text-gebeta-black hover:bg-gebeta-gold-light"
          >
            Retry Dashboard
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-gebeta-border px-5 py-2.5 text-xs font-medium text-gray-200 hover:border-gebeta-gold"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
