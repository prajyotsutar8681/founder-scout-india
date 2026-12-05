import { createFileRoute, Link } from "@tanstack/react-router";
import { ExternalLink, Lock, RotateCcw, Send, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Avatar, EmptyState, PageHeader, Panel, Pill, StatusBadge } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  buildTestSend,
  emailStats,
  generateEmail,
  TONES,
  type TestSend,
} from "@/services/emailGenerator";
import { hasProfileSignal } from "@/services/matchingEngine";
import { useStore } from "@/state/store";
import type { EmailTone, MatchResult } from "@/types";

const TITLE = "Email Studio — ReachFoundry";
const DESCRIPTION =
  "Review grounded cold-email drafts for each founder and safely send a test to your own inbox.";

const searchSchema = z.object({ founder: z.string().catch("").default("") });

export const Route = createFileRoute("/studio")({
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
  component: StudioPage,
});

function StudioPage() {
  const { founder: founderId } = Route.useSearch();
  const { state, matches, matchById, hydrated } = useStore();

  if (!hydrated) return <Skeleton className="h-96 rounded-lg" />;

  if (!hasProfileSignal(state.profile)) {
    return (
      <>
        <PageHeader step="Email Studio" title="Review & send emails" description={DESCRIPTION} />
        <EmptyState
          title="Add your background first"
          body="Drafts are built only from facts in your profile, so the studio needs one to work with."
          action={
            <Button variant="brand" asChild>
              <Link to="/">Go to Your Profile</Link>
            </Button>
          }
        />
      </>
    );
  }

  const top = matches.slice(0, 12);
  const tracked = matches.filter((m) => state.outreach[m.founder.id] && !top.includes(m));
  const selected = matchById.get(founderId);
  const list = [
    ...(selected && !top.includes(selected) && !tracked.includes(selected) ? [selected] : []),
    ...top,
    ...tracked,
  ];
  const active = selected ?? list[0];

  return (
    <>
      <PageHeader
        step="Email Studio"
        title="Review & send emails"
        description="Every sentence is assembled from your extracted facts and the founder's record. Sends go to your own inbox only."
      />
      <div className="grid gap-5 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <Panel className="self-start overflow-hidden">
          <h2 className="border-b px-4 py-3.5 font-display text-xs font-bold text-brand uppercase">
            Top-ranked founders
          </h2>
          <ul className="max-h-[70vh] divide-y overflow-y-auto">
            {list.map((m) => {
              const record = state.outreach[m.founder.id];
              const isActive = m.founder.id === active?.founder.id;
              return (
                <li key={m.founder.id}>
                  <Link
                    to="/studio"
                    search={{ founder: m.founder.id }}
                    aria-current={isActive ? "true" : undefined}
                    className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 px-3 py-2.5 transition-colors hover:bg-accent ${isActive ? "bg-brand-soft" : ""}`}
                  >
                    <Avatar name={m.founder.founderName} className="size-8 text-xs" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">
                        {m.founder.founderName}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {m.founder.company}
                      </span>
                    </span>
                    <span className="flex flex-col items-end gap-1">
                      <span className="font-mono text-xs font-medium tabular-nums">{m.score}%</span>
                      {record ? (
                        <StatusBadge status={record.status} />
                      ) : (
                        <span className="text-[11px] text-muted-foreground">No draft</span>
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Panel>

        {active ? <Composer key={active.founder.id} match={active} /> : null}
      </div>
    </>
  );
}

function Composer({ match }: { match: MatchResult }) {
  const { state, saveDraft, logTestSend, setTestEmail } = useStore();
  const founder = match.founder;
  const record = state.outreach[founder.id];
  const [tone, setTone] = useState<EmailTone>(record?.tone ?? "builder");
  const generated = generateEmail(state.profile, match, tone);
  const [subject, setSubject] = useState(record?.subject ?? generated.subject);
  const [body, setBody] = useState(record?.body ?? generated.body);
  const [lastSend, setLastSend] = useState<TestSend | null>(null);
  const stats = emailStats(body);
  const edited = subject !== generated.subject || body !== generated.body;

  const persist = (next: { tone?: EmailTone; subject?: string; body?: string }) =>
    saveDraft(founder.id, {
      tone: next.tone ?? tone,
      subject: next.subject ?? subject,
      body: next.body ?? body,
    });

  const regenerate = (nextTone: EmailTone) => {
    const email = generateEmail(state.profile, match, nextTone);
    setTone(nextTone);
    setSubject(email.subject);
    setBody(email.body);
    persist({ tone: nextTone, subject: email.subject, body: email.body });
  };

  const prepare = (): TestSend | null => {
    if (!subject.trim() || !body.trim()) {
      toast.error("Add a subject and body first");
      return null;
    }
    try {
      return buildTestSend({
        testEmail: state.testEmail,
        founder,
        subject: subject.trim(),
        body: body.trim(),
      });
    } catch (error) {
      toast.error(
        error instanceof Error && error.message.startsWith("Sandbox")
          ? error.message
          : "Enter a valid email address for your test inbox",
      );
      return null;
    }
  };

  const sendTest = () => {
    const send = prepare();
    if (!send) return;
    logTestSend(founder.id, { tone }, { to: send.to, subject: send.subject, body: send.body });
    persist({});
    setLastSend(send);
    toast.success("Test email delivered (simulated)", {
      description: `To ${send.to} · logged in Outreach Tracker · ${founder.founderName} was not contacted.`,
    });
  };

  const openMailClient = () => {
    const send = lastSend ?? prepare();
    if (send) window.location.href = send.mailto;
  };

  return (
    <Panel className="min-w-0">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b px-5 py-4">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold">
            To {founder.founderName} · {founder.company}
          </h2>
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
            <Lock className="size-3 shrink-0" />
            <span className="truncate font-mono">{founder.emailPattern}</span>
            <span className="shrink-0">· locked in sandbox</span>
          </p>
        </div>
        <Pill tone="brand">{match.score}% match</Pill>
      </div>

      <div className="px-5 py-4">
        <div role="tablist" aria-label="Tone and angle" className="grid gap-2 sm:grid-cols-3">
          {TONES.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={tone === t.id}
              onClick={() => regenerate(t.id)}
              className={`rounded-lg border px-3 py-2 text-left transition-colors ${tone === t.id ? "border-brand bg-brand-soft" : "hover:bg-accent"}`}
            >
              <span className="block text-sm font-medium">{t.label}</span>
              <span className="block text-xs text-muted-foreground">{t.hint}</span>
            </button>
          ))}
        </div>

        <div className="mt-4">
          <p className="mb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            Facts woven into this draft
          </p>
          <div className="flex flex-wrap gap-1.5" data-testid="grounding">
            {generated.grounding.map((g) => (
              <Pill key={g.label} tone={g.label === "Hook" ? "success" : "brand"}>
                <span className="truncate">
                  {g.label}: {g.value}
                </span>
              </Pill>
            ))}
          </div>
        </div>

        <div className="mt-5 grid gap-1.5">
          <Label htmlFor="subject">Subject line</Label>
          <Input
            id="subject"
            value={subject}
            maxLength={150}
            onChange={(e) => {
              setSubject(e.target.value);
              persist({ subject: e.target.value });
            }}
          />
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground">A/B ideas:</span>
            {[generated.subject, ...generated.subjectAlternatives]
              .filter((s) => s !== subject)
              .map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setSubject(s);
                    persist({ subject: s });
                  }}
                  className="max-w-full truncate rounded-full border px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  {s}
                </button>
              ))}
          </div>
        </div>

        <div className="mt-4 grid gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="body">Email body</Label>
            {edited && (
              <button
                type="button"
                onClick={() => regenerate(tone)}
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="size-3" /> Reset to generated draft
              </button>
            )}
          </div>
          <Textarea
            id="body"
            value={body}
            maxLength={5000}
            onChange={(e) => {
              setBody(e.target.value);
              persist({ body: e.target.value });
            }}
            className="min-h-64 resize-y text-sm leading-relaxed"
          />
          <p className="text-xs text-muted-foreground" data-testid="email-stats">
            <span className="font-medium text-foreground tabular-nums">{stats.words} words</span> ·
            ~{stats.readSeconds} sec read ·{" "}
            <span
              className={
                stats.level === "high"
                  ? "font-medium text-success"
                  : stats.level === "medium"
                    ? "font-medium text-warning"
                    : "font-medium text-destructive"
              }
            >
              {stats.replyLabel}
            </span>
            <span className="ml-1">(length-based estimate)</span>
          </p>
        </div>
      </div>

      <div className="rounded-b-2xl border-t bg-background/40 px-5 py-4">
        <div className="mb-3 flex items-center gap-1.5 text-xs font-medium text-success">
          <ShieldCheck className="size-3.5" /> Safe-send: test emails only ever go to your own
          address
        </div>
        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="test-email">Your Test Recipient Email</Label>
            <Input
              id="test-email"
              type="email"
              value={state.testEmail}
              maxLength={255}
              onChange={(e) => {
                setTestEmail(e.target.value);
                setLastSend(null);
              }}
              className="max-w-sm bg-card"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="brand" onClick={sendTest}>
              <Send /> Send Test Email
            </Button>
            <Button variant="outline" onClick={openMailClient}>
              <ExternalLink /> Open in Default Mail Client (mailto:)
            </Button>
          </div>
        </div>
        {lastSend && (
          <div
            role="status"
            className="mt-3 rounded-md border border-success/20 bg-success-soft p-3 text-xs"
          >
            <p className="font-medium text-success">
              Logged as “Test Sent” · delivered to {lastSend.to} (simulated)
            </p>
            <p className="mt-1 text-muted-foreground">
              No real email left this browser. Use the mail-client button to actually send this
              draft to yourself, or{" "}
              <Link
                to="/tracker"
                className="font-medium text-foreground underline underline-offset-2"
              >
                view it in the tracker
              </Link>
              .
            </p>
          </div>
        )}
      </div>
    </Panel>
  );
}
