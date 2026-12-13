export const metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-6 text-sm text-gray-300 leading-relaxed">
      <h1 className="font-display text-3xl font-bold text-white">Privacy Policy</h1>
      <p className="text-xs text-gebeta-muted">
        GEBETA — Ethiopian Gaming &amp; Esports Network
      </p>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-semibold text-white">
          1. Data Collection &amp; Purpose
        </h2>
        <p>
          GEBETA stores account credentials securely through Supabase Authentication and
          saves profile, booking, registration, and community data in PostgreSQL protected
          by Row Level Security.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-semibold text-white">
          2. Protection for Younger Users
        </h2>
        <p>
          Accounts marked as under 18 automatically enforce stricter privacy defaults,
          hiding personal contact details from public profile views.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg font-semibold text-white">
          3. Booking Contact Information
        </h2>
        <p>
          Contact phone numbers entered in booking requests are shared only with the
          respective gaming zone owner and platform administrators to coordinate your
          booking.
        </p>
      </section>
    </div>
  );
}
