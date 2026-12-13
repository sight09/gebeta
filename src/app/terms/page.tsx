export const metadata = {
  title: "Terms and Conditions",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-6 text-sm text-gray-300 leading-relaxed">
      <h1 className="font-display text-3xl font-bold text-white">
        Terms and Conditions
      </h1>
      <p className="text-xs text-gebeta-muted">
        GEBETA — Ethiopian Gaming &amp; Esports Network
      </p>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-semibold text-white">
          1. Platform Role &amp; Bookings
        </h2>
        <p>
          GEBETA connects gamers with gaming zones, organizations, tournament organizers,
          and local game developers. Booking requests submitted on GEBETA require manual
          confirmation by the gaming zone owner and do not guarantee real-time seat
          availability unless confirmed.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-semibold text-white">
          2. Verification &amp; Conduct
        </h2>
        <p>
          Facility owners, organizations, and developers must submit accurate information.
          Misrepresentation, harassment, spam, or unsafe conduct may result in rejection or
          account suspension by platform administrators.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-semibold text-white">
          3. Tournaments &amp; Events
        </h2>
        <p>
          Tournament rules, eligibility, and prize details are the responsibility of the
          listing organizer. Only authorized organizers and administrators may record
          official match schedules and results.
        </p>
      </section>
    </div>
  );
}
