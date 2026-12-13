import { redirect } from "next/navigation";
import { getDashboardPathForRole, requireAuth } from "@/lib/auth/rbac";

export const dynamic = "force-dynamic";

export default async function DashboardIndexPage() {
  const ctx = await requireAuth("/dashboard");
  redirect(getDashboardPathForRole(ctx.profile.role));
}
