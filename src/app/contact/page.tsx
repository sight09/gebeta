import Link from "next/link";
import { Mail, MapPin, Shield } from "lucide-react";

export const metadata = {
  title: "Contact GEBETA",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">Contact GEBETA</h1>
        <p className="mt-2 text-sm text-gebeta-muted">
          Questions about gaming zone verification, organization onboarding, safety
          reports, or community events.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-2">
          <Mail className="h-5 w-5 text-gebeta-gold" />
          <h2 className="font-display text-base font-semibold text-white">
            Platform Support &amp; Verification
          </h2>
          <p className="text-xs text-gebeta-muted">
            Configure your official support email in deployment documentation before launch.
          </p>
          <p className="text-sm text-gebeta-gold-light">support@gebeta.et (placeholder)</p>
        </div>

        <div className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-2">
          <MapPin className="h-5 w-5 text-gebeta-gold" />
          <h2 className="font-display text-base font-semibold text-white">
            Community Hub
          </h2>
          <p className="text-xs text-gebeta-muted">
            Serving gamers, lounges, and developers across Addis Ababa and Ethiopia.
          </p>
          <p className="text-sm text-gray-200">Addis Ababa, Ethiopia</p>
        </div>
      </div>

      <div className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Shield className="h-4 w-4 text-ethiopia-green" />
          <span>Need to report a listing or safety issue?</span>
        </div>
        <p className="text-xs text-gebeta-muted leading-relaxed">
          Signed-in users can report any gaming zone, tournament, community, game, or
          profile directly using the Report button on that page. Reports are reviewed by
          GEBETA administrators.
        </p>
        <Link
          href="/zones"
          className="inline-block text-xs font-semibold text-gebeta-gold hover:underline"
        >
          Return to platform discovery &rarr;
        </Link>
      </div>
    </div>
  );
}
