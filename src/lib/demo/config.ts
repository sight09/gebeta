export const DEMO_COOKIE_NAME = "gebeta_demo_user_id";

/**
 * Strictly enabled ONLY in local development when explicitly opted-in via
 * GEBETA_DEMO_MODE=true. Guaranteed false in production builds.
 */
export function isDemoModeEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.GEBETA_DEMO_MODE?.trim().toLowerCase() === "true"
  );
}
