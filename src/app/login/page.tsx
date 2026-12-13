import { Suspense } from "react";
import { isDemoModeEnabled } from "@/lib/demo/config";
import { LoginForm } from "@/components/auth/LoginForm";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const demoMode = isDemoModeEnabled();
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-gebeta-muted">Loading login...</div>}>
      <LoginForm demoMode={demoMode} />
    </Suspense>
  );
}
