"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { GebetaLogo } from "@/components/brand/GebetaLogo";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { registerSchema } from "@/lib/validation/schemas";
import { ETHIOPIAN_CITIES } from "@/lib/utils";
import { SupabaseSetupNotice } from "@/components/ui/SupabaseSetupNotice";

type RegisterValues = z.input<typeof registerSchema>;

const ROLE_OPTIONS = [
  { value: "gamer", label: "Gamer — Discover zones, compete, join communities" },
  { value: "zone_owner", label: "Gaming Zone Owner — List facility & manage bookings" },
  { value: "org_rep", label: "Organization Representative — Manage org & teams" },
  { value: "tournament_organizer", label: "Tournament Organizer — Host & run events" },
] as const;

function RegisterFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole = searchParams.get("role");
  const defaultRole =
    initialRole === "zone_owner" ||
    initialRole === "org_rep" ||
    initialRole === "tournament_organizer"
      ? initialRole
      : "gamer";

  const [serverError, setServerError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const configured = isSupabaseConfigured();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: defaultRole,
      city: "Addis Ababa",
      isMinor: false,
    },
  });

  async function onSubmit(values: RegisterValues) {
    setServerError(null);
    setSuccessMsg(null);
    if (!configured) {
      setServerError("Supabase credentials are not configured yet.");
      return;
    }

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            username: values.username,
            display_name: values.displayName,
            role: values.role,
            city: values.city,
            is_minor: Boolean(values.isMinor),
          },
        },
      });

      if (error) {
        setServerError(error.message);
        return;
      }

      if (data.session) {
        router.push("/dashboard");
        router.refresh();
      } else {
        setSuccessMsg(
          "Account created! Check your email inbox to verify your address before logging in."
        );
      }
    } catch {
      setServerError("Registration failed. Please try again.");
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <div className="mb-8 flex flex-col items-center text-center">
        <GebetaLogo variant="full" priority />
        <h1 className="mt-6 font-display text-2xl font-bold text-white">
          Join GEBETA (ገበታ)
        </h1>
        <p className="mt-1 text-sm text-gebeta-muted">
          Create your account across Ethiopia&apos;s gaming &amp; esports ecosystem.
        </p>
      </div>

      {!configured && (
        <div className="mb-6">
          <SupabaseSetupNotice />
        </div>
      )}

      <div className="rounded-2xl border border-gebeta-border bg-gebeta-charcoal p-6 sm:p-8 shadow-lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="displayName" className="block text-xs font-medium text-gray-300">
                Display Name
              </label>
              <input
                id="displayName"
                type="text"
                {...register("displayName")}
                className="mt-1 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2.5 text-sm text-white focus:border-gebeta-gold focus:outline-none"
                placeholder="Abebe Bikila"
              />
              {errors.displayName && (
                <p className="mt-1 text-xs text-red-400">{errors.displayName.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="username" className="block text-xs font-medium text-gray-300">
                Username
              </label>
              <input
                id="username"
                type="text"
                {...register("username")}
                className="mt-1 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2.5 text-sm text-white focus:border-gebeta-gold focus:outline-none"
                placeholder="abebe_gg"
              />
              {errors.username && (
                <p className="mt-1 text-xs text-red-400">{errors.username.message}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="email" className="block text-xs font-medium text-gray-300">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              {...register("email")}
              className="mt-1 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2.5 text-sm text-white focus:border-gebeta-gold focus:outline-none"
              placeholder="gamer@example.com"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="role" className="block text-xs font-medium text-gray-300">
                Account Role
              </label>
              <select
                id="role"
                {...register("role")}
                className="mt-1 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2.5 text-sm text-white focus:border-gebeta-gold focus:outline-none"
              >
                {ROLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {errors.role && (
                <p className="mt-1 text-xs text-red-400">{errors.role.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="city" className="block text-xs font-medium text-gray-300">
                City
              </label>
              <select
                id="city"
                {...register("city")}
                className="mt-1 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2.5 text-sm text-white focus:border-gebeta-gold focus:outline-none"
              >
                {ETHIOPIAN_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              {errors.city && (
                <p className="mt-1 text-xs text-red-400">{errors.city.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="password" className="block text-xs font-medium text-gray-300">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                {...register("password")}
                className="mt-1 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2.5 text-sm text-white focus:border-gebeta-gold focus:outline-none"
                placeholder="Min 8 characters"
              />
              {errors.password && (
                <p className="mt-1 text-xs text-red-400">{errors.password.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-xs font-medium text-gray-300">
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                {...register("confirmPassword")}
                className="mt-1 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3 py-2.5 text-sm text-white focus:border-gebeta-gold focus:outline-none"
                placeholder="Repeat password"
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-red-400">{errors.confirmPassword.message}</p>
              )}
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-lg border border-gebeta-border bg-gebeta-black/60 p-3 text-xs text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              {...register("isMinor")}
              className="mt-0.5 rounded border-gebeta-border bg-gebeta-black text-gebeta-gold focus:ring-gebeta-gold"
            />
            <span>
              I am under 18 (enable enhanced minor privacy protections — hides contact details
              and restricts public contact exposure).
            </span>
          </label>

          {serverError && (
            <div className="rounded-lg border border-ethiopia-red/40 bg-ethiopia-red/10 p-3 text-xs text-red-300">
              {serverError}
            </div>
          )}

          {successMsg && (
            <div className="rounded-lg border border-ethiopia-green/40 bg-ethiopia-green/15 p-3 text-xs text-emerald-300">
              {successMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || !configured}
            className="w-full rounded-lg bg-gebeta-gold px-4 py-2.5 text-sm font-semibold text-gebeta-black hover:bg-gebeta-gold-light transition-colors disabled:opacity-50"
          >
            {isSubmitting ? "Creating account..." : "Create GEBETA Account"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-gebeta-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-gebeta-gold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-gebeta-muted">Loading registration...</div>}>
      <RegisterFormInner />
    </Suspense>
  );
}
