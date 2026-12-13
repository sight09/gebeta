import { CheckCircle2, Clock, ShieldAlert, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type StatusKind =
  | "verified"
  | "pending"
  | "rejected"
  | "suspended"
  | "accepted"
  | "cancelled"
  | "completed"
  | "draft"
  | "published"
  | "registration_open"
  | "registration_closed"
  | "ongoing"
  | "active"
  | "flagged"
  | "open"
  | "in_review"
  | "resolved"
  | "dismissed";

const STATUS_STYLES: Record<string, { label: string; classes: string; icon: "check" | "clock" | "x" | "alert" }> = {
  verified: {
    label: "Verified Facility",
    classes: "border-ethiopia-green/40 bg-ethiopia-green/15 text-emerald-300",
    icon: "check",
  },
  accepted: {
    label: "Accepted",
    classes: "border-ethiopia-green/40 bg-ethiopia-green/15 text-emerald-300",
    icon: "check",
  },
  completed: {
    label: "Completed",
    classes: "border-gebeta-gold/40 bg-gebeta-gold/15 text-gebeta-gold-light",
    icon: "check",
  },
  registration_open: {
    label: "Registration Open",
    classes: "border-ethiopia-green/40 bg-ethiopia-green/15 text-emerald-300",
    icon: "check",
  },
  published: {
    label: "Published",
    classes: "border-gebeta-gold/40 bg-gebeta-gold/15 text-gebeta-gold-light",
    icon: "check",
  },
  ongoing: {
    label: "Ongoing",
    classes: "border-ethiopia-yellow/40 bg-ethiopia-yellow/15 text-yellow-200",
    icon: "clock",
  },
  pending: {
    label: "Pending Review",
    classes: "border-ethiopia-yellow/40 bg-ethiopia-yellow/15 text-yellow-200",
    icon: "clock",
  },
  in_review: {
    label: "In Review",
    classes: "border-ethiopia-yellow/40 bg-ethiopia-yellow/15 text-yellow-200",
    icon: "clock",
  },
  open: {
    label: "Open",
    classes: "border-ethiopia-yellow/40 bg-ethiopia-yellow/15 text-yellow-200",
    icon: "alert",
  },
  draft: {
    label: "Draft",
    classes: "border-gebeta-border bg-gebeta-surface text-gebeta-muted",
    icon: "clock",
  },
  registration_closed: {
    label: "Registration Closed",
    classes: "border-gebeta-border bg-gebeta-surface text-gebeta-muted",
    icon: "x",
  },
  rejected: {
    label: "Rejected",
    classes: "border-ethiopia-red/40 bg-ethiopia-red/15 text-red-300",
    icon: "x",
  },
  cancelled: {
    label: "Cancelled",
    classes: "border-gebeta-border bg-gebeta-surface text-gebeta-muted",
    icon: "x",
  },
  suspended: {
    label: "Suspended",
    classes: "border-ethiopia-red/40 bg-ethiopia-red/15 text-red-300",
    icon: "alert",
  },
  flagged: {
    label: "Flagged",
    classes: "border-ethiopia-red/40 bg-ethiopia-red/15 text-red-300",
    icon: "alert",
  },
  active: {
    label: "Active",
    classes: "border-ethiopia-green/40 bg-ethiopia-green/15 text-emerald-300",
    icon: "check",
  },
  resolved: {
    label: "Resolved",
    classes: "border-ethiopia-green/40 bg-ethiopia-green/15 text-emerald-300",
    icon: "check",
  },
  dismissed: {
    label: "Dismissed",
    classes: "border-gebeta-border bg-gebeta-surface text-gebeta-muted",
    icon: "x",
  },
};

export function StatusBadge({
  status,
  customLabel,
  className,
}: {
  status: StatusKind | string;
  customLabel?: string;
  className?: string;
}) {
  const cfg = STATUS_STYLES[status] ?? {
    label: status.replace(/_/g, " "),
    classes: "border-gebeta-border bg-gebeta-surface text-gebeta-muted",
    icon: "clock" as const,
  };

  const Icon =
    cfg.icon === "check"
      ? CheckCircle2
      : cfg.icon === "x"
      ? XCircle
      : cfg.icon === "alert"
      ? ShieldAlert
      : Clock;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
        cfg.classes,
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{customLabel ?? cfg.label}</span>
    </span>
  );
}
