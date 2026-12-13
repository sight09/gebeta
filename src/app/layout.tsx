import type { Metadata } from "next";
import { Oxanium } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopNav } from "@/components/layout/TopNav";
import { Footer } from "@/components/layout/Footer";
import { DemoModeBanner } from "@/components/ui/DemoModeBanner";
import { getCurrentUserContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { readDemoStore } from "@/lib/demo/store";

const oxanium = Oxanium({
  subsets: ["latin"],
  variable: "--font-oxanium",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "GEBETA (ገበታ) — Ethiopian Gaming & Esports Network",
    template: "%s | GEBETA",
  },
  description:
    "Discover gaming zones, connect with gamers, compete in esports tournaments, and explore Ethiopian game development. PLAY. CONNECT. GROW.",
  icons: {
    icon: "/brand/gebeta-icon.svg",
    apple: "/brand/gebeta-icon.svg",
  },
  openGraph: {
    title: "GEBETA — Ethiopian Gaming & Esports Network",
    description:
      "PLAY. CONNECT. GROW. Discover gaming zones, tournaments, communities, and Ethiopian games.",
    type: "website",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const demoMode = isDemoModeEnabled();
  const authCtx = await getCurrentUserContext();
  let unreadNotifications = 0;

  if (authCtx) {
    if (demoMode) {
      const store = readDemoStore();
      unreadNotifications = store.notifications.filter(
        (n) => n.user_id === authCtx.userId && !n.is_read
      ).length;
    } else {
      const supabase = await createServerSupabaseClient();
      if (supabase) {
        const { count } = await supabase
          .from("notifications")
          .select("*", { count: "exact", head: true })
          .eq("user_id", authCtx.userId)
          .eq("is_read", false);
        unreadNotifications = count ?? 0;
      }
    }
  }

  const isSignedIn = Boolean(authCtx?.profile);

  return (
    <html lang="en">
      <body className={`${oxanium.variable} min-h-screen bg-gebeta-black text-gray-100 font-sans antialiased`}>
        {/* Atmospheric GEBETA backdrop across the platform */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/gebeta-hero-bg.jpg"
            alt=""
            className="h-full w-full object-cover object-center opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-gebeta-black/85 via-gebeta-black/90 to-gebeta-black" />
        </div>

        {isSignedIn ? (
          /* Signed-in users get the collapsible Sidebar workspace */
          <div className="relative z-10 flex min-h-screen flex-col lg:flex-row">
            <Sidebar
              profile={authCtx?.profile ?? null}
              unreadNotifications={unreadNotifications}
            />
            <div className="flex min-w-0 flex-1 flex-col">
              {demoMode && <DemoModeBanner />}
              <main className="flex-1">{children}</main>
              <Footer />
            </div>
          </div>
        ) : (
          /* Visitors see a clean full-width landing experience with TopNav */
          <div className="relative z-10 flex min-h-screen flex-col">
            {demoMode && <DemoModeBanner />}
            <TopNav />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        )}
      </body>
    </html>
  );
}
