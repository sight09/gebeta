import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface GebetaLogoProps {
  variant?: "full" | "compact" | "icon";
  href?: string;
  className?: string;
  priority?: boolean;
}

export const GEBETA_LOGO_PATHS = {
  full: "/brand/gebeta-logo.svg",
  icon: "/brand/gebeta-icon.svg",
} as const;

export function GebetaLogo({
  variant = "full",
  href = "/",
  className,
  priority = false,
}: GebetaLogoProps) {
  const isIcon = variant === "icon";
  const isCompact = variant === "compact";

  const content = (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      {isIcon ? (
        <Image
          src={GEBETA_LOGO_PATHS.icon}
          alt="GEBETA emblem"
          width={36}
          height={36}
          priority={priority}
          className="h-9 w-9 shrink-0 object-contain rounded-lg"
        />
      ) : isCompact ? (
        <>
          <Image
            src={GEBETA_LOGO_PATHS.icon}
            alt="GEBETA emblem"
            width={34}
            height={34}
            priority={priority}
            className="h-8 w-8 shrink-0 object-contain rounded-lg"
          />
          <span className="flex flex-col leading-none">
            <span className="font-display text-lg font-extrabold tracking-wider text-gebeta-gold-light">
              GEBETA
            </span>
            <span className="text-[10px] tracking-widest text-gebeta-muted">
              ገበታ
            </span>
          </span>
        </>
      ) : (
        <Image
          src={GEBETA_LOGO_PATHS.full}
          alt="GEBETA — ገበታ Ethiopian Gaming & Esports Network"
          width={180}
          height={55}
          priority={priority}
          className="h-11 w-auto shrink-0 object-contain"
        />
      )}
    </span>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      aria-label="GEBETA Home"
      className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-gebeta-gold rounded-lg"
    >
      {content}
    </Link>
  );
}
