"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FlaskConical } from "lucide-react";
import { GebetaLogo } from "@/components/brand/GebetaLogo";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { loginSchema } from "@/lib/validation/schemas";
import { SupabaseSetupNotice } from "@/components/ui/SupabaseSetupNotice";
import type { UserRole } from "@/types/database";

type LoginValues = z.infer<typeof loginSchema>;

const DEMO_ROLES: Array<{ role: UserRole; label: string; desc: string }> = [
  { role: "gamer", label: "Demo Gamer", desc: "Browse zones, submit bookings, join events" },
  { role: "zone_owner", label: "Demo Zone Owner", desc: "Manage facility & accept/reject bookings" },
  { role: "org_rep", label: "Demo Org Rep", desc: "Manage esports organization & teams" },
  { role: "tournament_organizer", label: "Demo Organizer", desc: "Create tournaments & record scores" },
  { role: "admin", label: "Demo Admin", desc: "Verify zones, orgs, games & moderate" },
];

export function LoginForm({ demoMode }: { demoMode: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next") ?? "/dashboard";
  const safeNext = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/dashboard";

  const [serverError, setServerError] = useState<string | null>(null);
  const [demoLoadingRole, setDemoLoadingRole] = useState<UserRole | null>(null);
  const configured = isSupabaseConfigured();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(values: LoginValues) {
    setServerError(null);
    if (!configured) {
      setServerError("Supabase credentials are not configured yet.");
      return;
    }

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (error) {
        setServerError(error.message);
        return;
      }

      router.push(safeNext);
      router.refresh();
    } catch {
      setServerError("Unable to sign in right now. Please try again.");
    }
  }

  async function handleDemoLogin(role: UserRole) {
    setServerError(null);
    setDemoLoadingRole(role);
    try {
      const res = await fetch("/api/demo/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error ?? "Demo login failed.");
        return;
      }
      router.push(data.redirectTo ?? "/dashboard");
      router.refresh();
    } finally {
      setDemoLoadingRole(null);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="mb-8 flex flex-col items-center text-center">
        <GebetaLogo variant="full" priority />
        <h1 className="mt-6 font-display text-2xl font-bold text-white">
          Sign in to GEBETA
        </h1>
        <p className="mt-1 text-sm text-gebeta-muted">
          Access your gaming profile, bookings, and ecosystem dashboard.
        </p>
      </div>

      {demoMode && (
        <div className="mb-6 rounded-2xl border border-gebeta-gold/40 bg-gebeta-charcoal p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-gebeta-gold-light">
            <FlaskConical className="h-4 w-4 text-gebeta-gold" />
            <span>Local Demo Quick-Login (Dev Only)</span>
          </div>
          <div className="grid gap-2">
            {DEMO_ROLES.map((item) => (
              <button
                key={item.role}
                type="button"
                disabled={demoLoadingRole !== null}
                onClick={() => handleDemoLogin(item.role)}
                className="flex items-center justify-between rounded-lg border border-gebeta-border bg-gebeta-black px-3.5 py-2.5 text-left hover:border-gebeta-gold transition-colors disabled:opacity-50"
              >
                <div>
                  <div className="text-xs font-semibold text-white">{item.label}</div>
                  <div className="text-[11px] text-gebeta-muted">{item.desc}</div>
                </div>
                <span className="text-xs font-semibold text-gebeta-gold">
                  {demoLoadingRole === item.role ? "Signing in..." : "Enter \u2192"}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {!configured && !demoMode && (
        <div className="mb-6">
          <SupabaseSetupNotice />
        </div>
      )}

      <div className="rounded-2xl border border-gebeta-border bg-gebeta-charcoal p-6 sm:p-8 shadow-lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-medium text-gray-300">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              {...register("email")}
              className="mt-1.5 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:border-gebeta-gold focus:outline-none"
              placeholder="player@example.com"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="block text-xs font-medium text-gray-300">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs text-gebeta-gold hover:text-gebeta-gold-light"
              >
                Forgot password?
              </Link>
            </div>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              {...register("password")}
              className="mt-1.5 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:border-gebeta-gold focus:outline-none"
              placeholder="••••••••"
            />
            {errors.password && (
              <p className="mt-1 text-xs text-red-400">{errors.password.message}</p>
            )}
          </div>

          {serverError && (
            <div className="rounded-lg border border-ethiopia-red/40 bg-ethiopia-red/10 p-3 text-xs text-red-300">
              {serverError}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || !configured}
            className="w-full rounded-lg bg-gebeta-gold px-4 py-2.5 text-sm font-semibold text-gebeta-black hover:bg-gebeta-gold-light transition-colors disabled:opacity-50"
          >
            {isSubmitting ? "Signing in..." : "Login"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-gebeta-muted">
          New to GEBETA?{" "}
          <Link href="/register" className="font-semibold text-gebeta-gold hover:underline">
            Join the Ethiopian Gaming Network
          </Link>
        </p>
      </div>
    </div>
  );
}
