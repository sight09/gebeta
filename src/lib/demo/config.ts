export const DEMO_COOKIE_NAME = "gebeta_demo_user_id";

/**
 * Enabled when GEBETA_DEMO_MODE="true" is explicitly configured in environment variables
 * (local .env.local or Vercel Environment Variables for demo/preview deployments).
 */
export function isDemoModeEnabled(): boolean {
  return process.env.GEBETA_DEMO_MODE?.trim().toLowerCase() === "true";
}
