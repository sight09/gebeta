"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { GebetaLogo } from "@/components/brand/GebetaLogo";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { forgotPasswordSchema } from "@/lib/validation/schemas";

type ForgotValues = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const configured = isSupabaseConfigured();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  async function onSubmit(values: ForgotValues) {
    setStatus(null);
    if (!configured) {
      setStatus({ ok: false, text: "Supabase is not configured yet." });
      return;
    }

    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });

    if (error) {
      setStatus({ ok: false, text: error.message });
    } else {
      setStatus({
        ok: true,
        text: "If an account exists for that email, a password reset link has been sent.",
      });
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="mb-8 flex flex-col items-center text-center">
        <GebetaLogo variant="compact" />
        <h1 className="mt-5 font-display text-2xl font-bold text-white">
          Recover Password
        </h1>
        <p className="mt-1 text-sm text-gebeta-muted">
          We will send a secure password reset link to your email.
        </p>
      </div>

      <div className="rounded-2xl border border-gebeta-border bg-gebeta-charcoal p-6 sm:p-8">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-medium text-gray-300">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              {...register("email")}
              className="mt-1 w-full rounded-lg border border-gebeta-border bg-gebeta-black px-3.5 py-2.5 text-sm text-white focus:border-gebeta-gold focus:outline-none"
              placeholder="player@example.com"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>
            )}
          </div>

          {status && (
            <div
              className={`rounded-lg p-3 text-xs ${
                status.ok
                  ? "border border-ethiopia-green/40 bg-ethiopia-green/15 text-emerald-300"
                  : "border border-ethiopia-red/40 bg-ethiopia-red/10 text-red-300"
              }`}
            >
              {status.text}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || !configured}
            className="w-full rounded-lg bg-gebeta-gold px-4 py-2.5 text-sm font-semibold text-gebeta-black hover:bg-gebeta-gold-light disabled:opacity-50"
          >
            {isSubmitting ? "Sending link..." : "Send Reset Link"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-gebeta-muted">
          <Link href="/login" className="text-gebeta-gold hover:underline">
            Back to login
          </Link>
        </p>
      </div>
    </div>
  );
}
