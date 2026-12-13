import { requireAuth } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { NotificationList } from "@/components/notifications/NotificationList";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { readDemoStore } from "@/lib/demo/store";
import type { Notification } from "@/types/database";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Notifications",
};

export default async function NotificationsPage() {
  const ctx = await requireAuth("/notifications");

  let items: Notification[] = [];
  if (isDemoModeEnabled()) {
    const store = readDemoStore();
    items = store.notifications.filter((n) => n.user_id === ctx.userId);
  } else {
    const supabase = await createServerSupabaseClient();
    const { data } = supabase
      ? await supabase
          .from("notifications")
          .select("*")
          .eq("user_id", ctx.userId)
          .order("created_at", { ascending: false })
          .limit(50)
      : { data: [] };
    items = (data as Notification[]) ?? [];
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          Notification Center
        </h1>
        <p className="mt-1 text-sm text-gebeta-muted">
          Updates on your bookings, tournaments, events, and community announcements.
        </p>
      </div>

      <NotificationList initialItems={items} />
    </div>
  );
}
