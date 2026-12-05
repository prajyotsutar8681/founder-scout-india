import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { OutreachStatus } from "@/types";

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (
    (
      (parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "")
    ).toUpperCase() || "?"
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-10 shrink-0 items-center justify-center rounded-full border bg-secondary text-sm font-semibold text-foreground",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

const PILL_TONES = {
  neutral: "border-border bg-card text-muted-foreground",
  brand: "border-brand/20 bg-brand-soft text-brand",
  success: "border-success/20 bg-success-soft text-success",
  warning: "border-warning/20 bg-warning-soft text-warning",
  ink: "border-primary bg-primary text-primary-foreground",
} as const;

export function Pill({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: keyof typeof PILL_TONES;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
        PILL_TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function ScoreRing({ score, size = 52 }: { score: number; size?: number }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  const strong = score >= 70;
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={score ? `${score}% match` : "No match score yet"}
    >
      <svg viewBox="0 0 48 48" className="size-full -rotate-90">
        <circle cx="24" cy="24" r={r} fill="none" strokeWidth="4" className="stroke-secondary" />
        {score > 0 && (
          <circle
            cx="24"
            cy="24"
            r={r}
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - score / 100)}
            className={strong ? "stroke-brand" : "stroke-muted-foreground"}
          />
        )}
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold tabular-nums">
        {score ? `${score}%` : "—"}
      </span>
    </div>
  );
}

export const STATUS_ORDER: OutreachStatus[] = [
  "Drafted",
  "Test Sent",
  "Follow-up Due",
  "Replied",
  "Call Booked",
];

const STATUS_TONE: Record<OutreachStatus, keyof typeof PILL_TONES> = {
  Drafted: "neutral",
  "Test Sent": "brand",
  "Follow-up Due": "warning",
  Replied: "success",
  "Call Booked": "ink",
};

export function StatusBadge({ status }: { status: OutreachStatus }) {
  return <Pill tone={STATUS_TONE[status]}>{status}</Pill>;
}

export function PageHeader({
  step,
  title,
  description,
  actions,
}: {
  step?: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {step ? (
          <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <span className="size-2 rounded-full bg-brand" aria-hidden />
            <span className="text-muted-foreground">ReachFoundry</span>
            <span className="text-brand">/</span>
            <span>{step}</span>
          </p>
        ) : null}
        <h1 className="font-display text-2xl leading-tight font-extrabold tracking-tight uppercase sm:text-3xl">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">{description}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cn("rounded-2xl border bg-card shadow-card", className)}>
      {children}
    </section>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <Panel className="flex flex-col items-center px-6 py-14 text-center">
      <h2 className="font-display text-base font-bold uppercase">{title}</h2>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </Panel>
  );
}

export function formatWhen(at: number): string {
  return new Date(at).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
