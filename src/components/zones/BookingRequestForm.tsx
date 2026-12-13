"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CalendarClock, CheckCircle2 } from "lucide-react";
import { bookingCreateSchema } from "@/lib/validation/schemas";

type BookingFormValues = z.input<typeof bookingCreateSchema>;

interface BookingRequestFormProps {
  zoneId: string;
  zoneName: string;
  equipmentOptions: string[];
  isLoggedIn: boolean;
  isOwner: boolean;
}

export function BookingRequestForm({
  zoneId,
  zoneName,
  equipmentOptions,
  isLoggedIn,
  isOwner,
}: BookingRequestFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const todayStr = new Date().toISOString().split("T")[0];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingCreateSchema),
    defaultValues: {
      zone_id: zoneId,
      preferred_date: todayStr,
      preferred_time: "14:00",
      duration_hours: 2,
      player_count: 1,
    },
  });

  if (!isLoggedIn) {
    return (
      <div className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-3">
        <div className="flex items-center gap-2 font-display text-lg font-bold text-white">
          <CalendarClock className="h-5 w-5 text-gebeta-gold" />
          <span>Request a Booking</span>
        </div>
        <p className="text-xs text-gebeta-muted leading-relaxed">
          Sign in to your GEBETA account to submit a booking request to {zoneName}.
          Bookings are confirmed manually by the facility owner.
        </p>
        <div className="flex gap-2.5 pt-1">
          <Link
            href="/login"
            className="rounded-lg bg-gebeta-gold px-4 py-2 text-xs font-semibold text-gebeta-black hover:bg-gebeta-gold-light"
          >
            Login to Book
          </Link>
          <Link
            href="/register"
            className="rounded-lg border border-gebeta-border px-4 py-2 text-xs font-medium text-gray-200 hover:border-gebeta-gold"
          >
            Join GEBETA
          </Link>
        </div>
      </div>
    );
  }

  if (isOwner) {
    return (
      <div className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6 space-y-2">
        <h3 className="font-display text-base font-bold text-white">Your Facility</h3>
        <p className="text-xs text-gebeta-muted">
          Manage incoming booking requests, equipment, and hours from your Owner
          Dashboard.
        </p>
        <Link
          href="/dashboard/owner"
          className="inline-block rounded-lg bg-gebeta-gold px-4 py-2 text-xs font-semibold text-gebeta-black"
        >
          Open Owner Dashboard
        </Link>
      </div>
    );
  }

  async function onSubmit(values: BookingFormValues) {
    setServerError(null);
    setSuccess(false);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error ?? "Failed to submit booking request.");
        return;
      }
      setSuccess(true);
      reset({
        zone_id: zoneId,
        preferred_date: todayStr,
        preferred_time: "14:00",
        duration_hours: 2,
        player_count: 1,
        contact_phone: "",
        notes: "",
      });
    } catch {
      setServerError("Network error while submitting booking request.");
    }
  }

  return (
    <div className="rounded-xl border border-gebeta-border bg-gebeta-charcoal p-6">
      <div className="flex items-center gap-2 font-display text-lg font-bold text-white">
        <CalendarClock className="h-5 w-5 text-gebeta-gold" />
        <span>Request a Booking</span>
      </div>
      <p className="mt-1 text-xs text-gebeta-muted">
        Manual confirmation by the zone owner. You will receive an in-app notification
        when they respond.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-3.5">
        <input type="hidden" {...register("zone_id")} />

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-gray-300">
              Preferred Date
            </label>
            <input
              type="date"
              min={todayStr}
              {...register("preferred_date")}
              className="mt-1 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
            />
            {errors.preferred_date && (
              <p className="mt-1 text-xs text-red-400">{errors.preferred_date.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300">
              Preferred Time
            </label>
            <input
              type="time"
              {...register("preferred_time")}
              className="mt-1 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
            />
            {errors.preferred_time && (
              <p className="mt-1 text-xs text-red-400">{errors.preferred_time.message}</p>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-gray-300">
              Duration (Hours)
            </label>
            <input
              type="number"
              min={1}
              max={12}
              {...register("duration_hours", { valueAsNumber: true })}
              className="mt-1 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
            />
            {errors.duration_hours && (
              <p className="mt-1 text-xs text-red-400">{errors.duration_hours.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300">
              Players
            </label>
            <input
              type="number"
              min={1}
              max={20}
              {...register("player_count", { valueAsNumber: true })}
              className="mt-1 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
            />
            {errors.player_count && (
              <p className="mt-1 text-xs text-red-400">{errors.player_count.message}</p>
            )}
          </div>
        </div>

        {equipmentOptions.length > 0 && (
          <div>
            <label className="block text-xs font-medium text-gray-300">
              Preferred Equipment (Optional)
            </label>
            <select
              {...register("requested_equipment")}
              className="mt-1 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
            >
              <option value="">Any available setup</option>
              {equipmentOptions.map((eq) => (
                <option key={eq} value={eq}>
                  {eq}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-gray-300">
            Contact Phone
          </label>
          <input
            type="tel"
            placeholder="+251 9XX XXX XXX"
            {...register("contact_phone")}
            className="mt-1 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
          />
          {errors.contact_phone && (
            <p className="mt-1 text-xs text-red-400">{errors.contact_phone.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-300">
            Notes (Games, seating, questions)
          </label>
          <textarea
            rows={2}
            {...register("notes")}
            placeholder="e.g., Looking for 2 PS5 stations for EA FC 25"
            className="mt-1 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2 text-sm text-white focus:border-gebeta-gold focus:outline-none"
          />
        </div>

        {serverError && (
          <div className="rounded-lg border border-ethiopia-red/40 bg-ethiopia-red/10 p-3 text-xs text-red-300">
            {serverError}
          </div>
        )}

        {success && (
          <div className="flex items-start gap-2 rounded-lg border border-ethiopia-green/40 bg-ethiopia-green/15 p-3 text-xs text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              Booking request sent! Track its status anytime in{" "}
              <Link href="/dashboard/gamer" className="underline font-semibold">
                My Dashboard
              </Link>
              .
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-gebeta-gold px-4 py-2.5 text-sm font-semibold text-gebeta-black hover:bg-gebeta-gold-light transition-colors disabled:opacity-50"
        >
          {isSubmitting ? "Submitting Request..." : "Submit Booking Request"}
        </button>
      </form>
    </div>
  );
}
