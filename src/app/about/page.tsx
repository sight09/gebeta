import Link from "next/link";
import { ShieldCheck, Target, Users, Compass } from "lucide-react";

export const metadata = {
  title: "About GEBETA",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      <section className="space-y-4">
        <span className="inline-block rounded-full border border-gebeta-gold/40 bg-gebeta-charcoal px-3 py-1 text-xs font-semibold text-gebeta-gold-light">
          GEBETA • ገበታ • PLAY. CONNECT. GROW.
        </span>
        <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
          Building Ethiopia&apos;s Unified Gaming &amp; Esports Ecosystem
        </h1>
        <p className="text-base text-gray-300 leading-relaxed">
          GEBETA brings Ethiopia&apos;s gaming community together by connecting gamers,
          gaming zones, esports organizations, tournaments, communities, and local game
          developers in one practical digital platform.
        </p>
      </section>

      <section className="grid gap-6 sm:grid-cols-2">
        <div className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6">
          <Compass className="h-5 w-5 text-gebeta-gold" />
          <h2 className="mt-3 font-display text-lg font-bold text-white">
            Verified Discovery
          </h2>
          <p className="mt-2 text-sm text-gebeta-muted leading-relaxed">
            Every gaming zone and official organization goes through administrator
            review before receiving a verified badge. Unverified listings are never
            displayed as officially verified.
          </p>
        </div>

        <div className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6">
          <ShieldCheck className="h-5 w-5 text-emerald-400" />
          <h2 className="mt-3 font-display text-lg font-bold text-white">
            Honest &amp; Safe Infrastructure
          </h2>
          <p className="mt-2 text-sm text-gebeta-muted leading-relaxed">
            GEBETA uses manual facility booking confirmation, protects younger players
            with enhanced privacy controls, and enforces role-based backend permissions.
          </p>
        </div>

        <div className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6">
          <Users className="h-5 w-5 text-yellow-300" />
          <h2 className="mt-3 font-display text-lg font-bold text-white">
            Community First
          </h2>
          <p className="mt-2 text-sm text-gebeta-muted leading-relaxed">
            Core gamer access remains free so players across Addis Ababa and regional
            cities can connect, organize events, and grow together.
          </p>
        </div>

        <div className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6">
          <Target className="h-5 w-5 text-red-400" />
          <h2 className="mt-3 font-display text-lg font-bold text-white">
            Local Game Creation
          </h2>
          <p className="mt-2 text-sm text-gebeta-muted leading-relaxed">
            Ethiopian indie studios and student developers can showcase games and receive
            visibility across the community without claiming unconfirmed partnerships.
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-bold text-white">
            Ready to participate?
          </h3>
          <p className="text-sm text-gebeta-muted">
            Create an account or explore verified gaming zones right now.
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/zones"
            className="rounded-lg border border-gebeta-border px-4 py-2 text-sm font-medium text-white hover:border-gebeta-gold"
          >
            Explore Zones
          </Link>
          <Link
            href="/register"
            className="rounded-lg bg-gebeta-gold px-4 py-2 text-sm font-semibold text-gebeta-black hover:bg-gebeta-gold-light"
          >
            Join GEBETA
          </Link>
        </div>
      </section>
    </div>
  );
}
