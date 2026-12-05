import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageSquareReply, PenLine, RotateCcw, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import {
  Avatar,
  EmptyState,
  formatWhen,
  PageHeader,
  Panel,
  STATUS_ORDER,
  StatusBadge,
} from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { hasProfileSignal } from "@/services/matchingEngine";
import { useStore } from "@/state/store";
import type { OutreachStatus } from "@/types";

const TITLE = "Outreach Tracker — ReachFoundry";
const DESCRIPTION =
  "Track every drafted and test-sent founder email through a simple pipeline, with notes and simulated replies.";

const searchSchema = z.object({
  status: z.string().catch("").default(""),
  q: z.string().catch("").default(""),
});

export const Route = createFileRoute("/tracker")({
  // zod 4 is a Standard Schema, which the router validates directly.
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TrackerPage,
});

function TrackerPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const {
    state,
    matches,
    matchById,
    hydrated,
    updateOutreach,
    simulateReply,
    removeOutreach,
    resetDemo,
  } = useStore();
  const [openId, setOpenId] = useState<string | null>(null);

  if (!hydrated) return <Skeleton className="h-96 rounded-lg" />;

  const records = Object.values(state.outreach).sort((a, b) => b.updatedAt - a.updatedAt);
  const hasProfile = hasProfileSignal(state.profile);
  const scored = records.map((r) => matchById.get(r.founderId)?.score ?? 0).filter(Boolean);
  const pool = scored.length ? scored : hasProfile ? matches.slice(0, 10).map((m) => m.score) : [];
  const avg = pool.length ? Math.round(pool.reduce((a, b) => a + b, 0) / pool.length) : 0;

  const kpis = [
    {
      label: "Founders Matched",
      value: hasProfile ? matches.filter((m) => m.score >= 70).length : 0,
      hint: "70% match or higher",
    },
    { label: "Emails Drafted", value: records.length, hint: "saved drafts" },
    {
      label: "Test Sent",
      value: records.filter((r) => r.sends.length).length,
      hint: "to your own inbox",
    },
    {
      label: "Simulated Replies",
      value: records.filter((r) => r.replies.length).length,
      hint: "lifecycle tests",
    },
    {
      label: "Avg. Match Score",
      value: avg ? `${avg}%` : "—",
      hint: scored.length ? "tracked founders" : "top 10 matches",
    },
  ];

  const status = STATUS_ORDER.find((s) => s === search.status) ?? "";
  const q = search.q.trim().toLowerCase();
  const visible = records.filter((r) => {
    if (status && r.status !== status) return false;
    if (!q) return true;
    const f = matchById.get(r.founderId)?.founder;
    return `${f?.founderName ?? ""} ${f?.company ?? ""} ${r.subject} ${r.notes}`
      .toLowerCase()
      .includes(q);
  });

  const open = openId ? state.outreach[openId] : undefined;
  const openFounder = open ? matchById.get(open.founderId)?.founder : undefined;
  const setFilter = (patch: Partial<typeof search>) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });

  return (
    <>
      <PageHeader
        step="Outreach Tracker"
        title="Track outreach"
        description="Your pipeline from first draft to call. Replies here are simulated so you can rehearse the full lifecycle."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              resetDemo();
              toast.success("Demo data reset", {
                description: "Sample profile and 3 tracked founders loaded.",
              });
            }}
          >
            <RotateCcw /> Reset Demo Data
          </Button>
        }
      />

      <dl className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-5">
        {kpis.map((k) => (
          <Panel key={k.label} className="group p-4 first:border-brand/40">
            <dt className="text-xs font-medium text-muted-foreground">{k.label}</dt>
            <dd className="mt-2 font-display text-2xl font-bold tabular-nums group-first:text-brand">
              {k.value}
            </dd>
            <p className="mt-0.5 text-xs text-muted-foreground">{k.hint}</p>
          </Panel>
        ))}
      </dl>

      <Panel className="mb-4 p-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label="Filter by pipeline stage"
          >
            {(["", ...STATUS_ORDER] as const).map((s) => {
              const count = s ? records.filter((r) => r.status === s).length : records.length;
              return (
                <button
                  key={s || "all"}
                  type="button"
                  aria-pressed={status === s}
                  onClick={() => setFilter({ status: s })}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${status === s ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-accent"}`}
                >
                  {s || "All"} <span className="tabular-nums opacity-70">{count}</span>
                </button>
              );
            })}
          </div>
          <div className="relative min-w-0 lg:ml-auto lg:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search.q}
              onChange={(e) => setFilter({ q: e.target.value.slice(0, 80) })}
              placeholder="Search founder, subject, notes"
              aria-label="Search outreach"
              className="h-9 bg-card pl-9"
            />
          </div>
        </div>
      </Panel>

      {!records.length ? (
        <EmptyState
          title="Nothing tracked yet"
          body="Draft an email for a founder and it shows up here. Send a test to move it along the pipeline."
          action={
            <Button variant="brand" asChild>
              <Link to="/founders">Browse matched founders</Link>
            </Button>
          }
        />
      ) : !visible.length ? (
        <EmptyState
          title="No outreach matches this filter"
          body="Pick another stage or clear the search."
        />
      ) : (
        <Panel className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Founder</TableHead>
                <TableHead className="text-right">Match</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last activity</TableHead>
                <TableHead className="text-right">Sent</TableHead>
                <TableHead className="text-right">Replies</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((r) => {
                const m = matchById.get(r.founderId);
                const f = m?.founder;
                return (
                  <TableRow key={r.founderId}>
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => setOpenId(r.founderId)}
                        className="flex items-center gap-2.5 text-left"
                      >
                        <Avatar name={f?.founderName ?? "?"} className="size-8 text-xs" />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium hover:underline">
                            {f?.founderName ?? "Removed founder"}
                          </span>
                          <span className="block max-w-56 truncate text-xs text-muted-foreground">
                            {f?.company} · {r.subject}
                          </span>
                        </span>
                      </button>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {m?.score ? `${m.score}%` : "—"}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={r.status}
                        onValueChange={(v) =>
                          updateOutreach(r.founderId, { status: v as OutreachStatus })
                        }
                      >
                        <SelectTrigger
                          aria-label={`Status for ${f?.founderName ?? "founder"}`}
                          className="h-8 w-40 bg-card text-xs"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_ORDER.map((s) => (
                            <SelectItem key={s} value={s}>
                              {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                      {formatWhen(r.updatedAt)}
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {r.sends.length}
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {r.replies.length}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => setOpenId(r.founderId)}>
                          View
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={!r.sends.length}
                          title={r.sends.length ? undefined : "Send a test email first"}
                          onClick={() => {
                            simulateReply(r.founderId);
                            toast.success(`Simulated reply from ${f?.founderName ?? "founder"}`);
                          }}
                        >
                          <MessageSquareReply /> Simulate reply
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Panel>
      )}

      <Sheet open={Boolean(open)} onOpenChange={(o) => !o && setOpenId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          {open && (
            <>
              <SheetHeader className="text-left">
                <SheetTitle>{openFounder?.founderName ?? "Outreach"}</SheetTitle>
                <SheetDescription>
                  {openFounder
                    ? `${openFounder.role} @ ${openFounder.company}`
                    : "Founder no longer in the database"}
                </SheetDescription>
              </SheetHeader>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <StatusBadge status={open.status} />
                <span className="text-xs text-muted-foreground">
                  Updated {formatWhen(open.updatedAt)}
                </span>
              </div>

              <div className="mt-5 grid gap-1.5">
                <Label htmlFor="notes">Private notes</Label>
                <Textarea
                  id="notes"
                  value={open.notes}
                  maxLength={2000}
                  onChange={(e) => updateOutreach(open.founderId, { notes: e.target.value })}
                  placeholder="Follow-up date, who referred you, what to mention next…"
                  className="min-h-24"
                />
              </div>

              <h3 className="mt-6 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {open.sends.length ? "Sent email snapshot" : "Current draft"}
              </h3>
              {(open.sends.length
                ? [...open.sends].reverse()
                : [{ at: open.updatedAt, to: "", subject: open.subject, body: open.body }]
              ).map((s, i) => (
                <article key={`${s.at}-${i}`} className="mt-2 rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">
                    {s.to ? `Test sent to ${s.to} · ${formatWhen(s.at)}` : "Not sent yet"}
                  </p>
                  <p className="mt-1.5 text-sm font-medium break-words">{s.subject}</p>
                  <pre className="mt-2 font-sans text-sm leading-relaxed break-words whitespace-pre-wrap text-muted-foreground">
                    {s.body}
                  </pre>
                </article>
              ))}

              {open.replies.length > 0 && (
                <>
                  <h3 className="mt-6 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Simulated replies
                  </h3>
                  {[...open.replies].reverse().map((r) => (
                    <article
                      key={r.at}
                      className="mt-2 rounded-lg border border-success/20 bg-success-soft p-3"
                    >
                      <p className="text-xs text-muted-foreground">{formatWhen(r.at)}</p>
                      <p className="mt-1 text-sm whitespace-pre-wrap">{r.text}</p>
                    </article>
                  ))}
                </>
              )}

              <div className="mt-6 flex flex-wrap gap-2">
                {openFounder && (
                  <Button asChild>
                    <Link to="/studio" search={{ founder: open.founderId }}>
                      <PenLine /> Open in Email Studio
                    </Link>
                  </Button>
                )}
                <Button
                  variant="outline"
                  disabled={!open.sends.length}
                  onClick={() => {
                    simulateReply(open.founderId);
                    toast.success("Simulated reply added");
                  }}
                >
                  <MessageSquareReply /> Simulate reply
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    removeOutreach(open.founderId);
                    setOpenId(null);
                  }}
                >
                  <Trash2 /> Remove
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
