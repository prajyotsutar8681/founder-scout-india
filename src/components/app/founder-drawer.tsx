import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  ExternalLink,
  GraduationCap,
  Briefcase,
  Rocket,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { websiteHost } from "@/data/indianStartups";
import { normalizeTerm } from "@/services/matchingEngine";
import { useStore } from "@/state/store";
import type { MatchResult } from "@/types";
import { Avatar, Pill, ScoreRing } from "./bits";

const MX_HOSTS: Record<string, string> = {
  "Google Workspace": "aspmx.l.google.com",
  "Zoho Mail": "mx.zoho.in",
  "Microsoft 365": "mail.protection.outlook.com",
};

const usd = (n: number) =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function Section({
  title,
  children,
  aside,
}: {
  title: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <section className="border-t px-6 py-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          {title}
        </h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Chips({ items, shared }: { items: string[]; shared: Set<string> }) {
  if (!items.length) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {items.map((item) => (
        <Pill key={item} tone={shared.has(normalizeTerm(item)) ? "brand" : "neutral"}>
          <span className="break-words">{item}</span>
        </Pill>
      ))}
    </div>
  );
}

function CostEstimator() {
  const [count, setCount] = useState(5000);
  const low = 0;
  const high = (count / 1000) * 0.35;
  const paid = (count / 1000) * 49;
  return (
    <div className="rounded-lg border bg-secondary/50 p-4">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor="cost-count" className="text-sm font-medium">
          Email Verification Cost Estimator
        </label>
        <span className="font-mono text-sm tabular-nums">
          {count.toLocaleString("en-IN")} founders
        </span>
      </div>
      <Slider
        id="cost-count"
        aria-label="Number of founders to verify"
        className="mt-3"
        min={500}
        max={50000}
        step={500}
        value={[count]}
        onValueChange={(v) => setCount(v[0] ?? 500)}
      />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-md border border-success/20 bg-success-soft p-3">
          <p className="text-xs font-medium text-success">Open-source pipeline</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums" data-testid="cost-oss">
            {usd(low)} – {usd(high)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Permutation + DNS MX + SMTP handshake · ~$0.00–$0.35 per 1,000
          </p>
        </div>
        <div className="rounded-md border bg-card p-3">
          <p className="text-xs font-medium text-muted-foreground">Paid finder tools</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums" data-testid="cost-paid">
            {usd(paid)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">~$49 per 1,000 verified addresses</p>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        You'd save about <span className="font-semibold text-foreground">{usd(paid - high)}</span> (
        {Math.round((1 - high / paid) * 100)}%) at this volume.
      </p>
    </div>
  );
}

export function FounderDrawer({
  match,
  onClose,
}: {
  match: MatchResult | undefined;
  onClose: () => void;
}) {
  const { state, ensureDraft, removeStartup } = useStore();
  const facts = state.profile.facts;

  return (
    <Sheet open={Boolean(match)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto p-0 sm:max-w-2xl">
        {match &&
          (() => {
            const f = match.founder;
            const bg = f.founderBackground;
            const host = websiteHost(f.website);
            const [first = "", ...rest] = f.founderName
              .toLowerCase()
              .replace(/[^a-z\s]/g, "")
              .split(/\s+/);
            const last = rest[rest.length - 1] ?? "";
            const confidence = Number.parseInt(f.patternConfidence, 10) || 85;
            const permutations = [
              { address: f.emailPattern, pattern: "first@domain", score: confidence },
              ...(last
                ? [
                    {
                      address: `${first}.${last}@${host}`,
                      pattern: "first.last@domain",
                      score: Math.round((100 - confidence) * 0.6),
                    },
                    {
                      address: `${first[0] ?? ""}${last}@${host}`,
                      pattern: "flast@domain",
                      score: Math.round((100 - confidence) * 0.3),
                    },
                  ]
                : []),
            ];
            const sharedSkills = new Set(match.sharedSkills.map(normalizeTerm));
            const founderShared = new Set(
              f.techTags.map(normalizeTerm).filter((t) => sharedSkills.has(t)),
            );
            const sharedDomains = new Set(match.sharedDomains.map(normalizeTerm));
            const timeline = [
              ...bg.education.map((e) => ({ icon: GraduationCap, label: "Education", value: e })),
              ...bg.previousCompanies.map((c) => ({
                icon: Briefcase,
                label: "Previously",
                value: c,
              })),
              { icon: Rocket, label: "Now", value: `${f.role}, ${f.company} — ${f.building}` },
            ];

            return (
              <>
                <SheetHeader className="space-y-0 px-6 pt-6 pb-5 text-left">
                  <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 pr-6">
                    <Avatar name={f.founderName} className="size-12 text-base" />
                    <div className="min-w-0">
                      <SheetTitle className="truncate text-base">{f.founderName}</SheetTitle>
                      <SheetDescription className="truncate">
                        {f.role} @ {f.company}
                      </SheetDescription>
                    </div>
                    <ScoreRing score={match.score} size={56} />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-3">
                    <Pill>{f.stage}</Pill>
                    <Pill>{f.city}</Pill>
                    <Pill>{f.domain}</Pill>
                    <a
                      href={f.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-brand hover:underline"
                    >
                      {host} <ExternalLink className="size-3" />
                    </a>
                    <a
                      href={`https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${f.founderName} ${f.company}`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-brand hover:underline"
                    >
                      Find on LinkedIn <ExternalLink className="size-3" />
                    </a>
                  </div>
                </SheetHeader>

                <Section title="Founder bio & career timeline">
                  <ol className="space-y-3">
                    {timeline.map((t) => (
                      <li
                        key={`${t.label}-${t.value}`}
                        className="grid grid-cols-[auto_minmax(0,1fr)] gap-3"
                      >
                        <span className="mt-0.5 inline-flex size-6 items-center justify-center rounded-full border bg-card">
                          <t.icon className="size-3.5 text-muted-foreground" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                            {t.label}
                          </p>
                          <p className="text-sm">{t.value}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                  <div className="mt-4 rounded-md border bg-secondary/50 p-3">
                    <p className="text-xs font-medium">Building right now</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{f.recentHook}.</p>
                    {bg.interests.length > 0 && (
                      <>
                        <p className="mt-3 text-xs font-medium">Why they care about builders</p>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          Publicly associated with {bg.interests.join(", ")} — a short, proof-led
                          note fits better than a résumé dump.
                        </p>
                      </>
                    )}
                  </div>
                </Section>

                <Section title="Commonality matrix">
                  <div className="overflow-hidden rounded-lg border">
                    <div className="grid grid-cols-[5.5rem_minmax(0,1fr)_minmax(0,1fr)] border-b bg-secondary/60 text-xs font-semibold">
                      <span className="p-2.5" />
                      <span className="border-l p-2.5">You</span>
                      <span className="border-l p-2.5">{f.founderName.split(" ")[0]}</span>
                    </div>
                    {[
                      {
                        row: "Skills",
                        you: <Chips items={facts.skills.slice(0, 12)} shared={sharedSkills} />,
                        them: <Chips items={f.techTags} shared={founderShared} />,
                      },
                      {
                        row: "Builder proof",
                        you: facts.projects.length ? (
                          <ul className="list-disc space-y-1 pl-4 text-xs">
                            {facts.projects.slice(0, 3).map((p) => (
                              <li key={p}>{p}</li>
                            ))}
                          </ul>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        ),
                        them: (
                          <ul className="list-disc space-y-1 pl-4 text-xs">
                            <li>{f.building}</li>
                            {bg.previousCompanies.slice(0, 2).map((c) => (
                              <li key={c}>{c}</li>
                            ))}
                          </ul>
                        ),
                      },
                      {
                        row: "Domain interests",
                        you: <Chips items={facts.domains} shared={sharedDomains} />,
                        them: <Chips items={[f.domain, ...bg.interests]} shared={new Set()} />,
                      },
                    ].map((r) => (
                      <div
                        key={r.row}
                        className="grid grid-cols-[5.5rem_minmax(0,1fr)_minmax(0,1fr)] border-b last:border-b-0"
                      >
                        <span className="p-2.5 text-xs font-medium text-muted-foreground">
                          {r.row}
                        </span>
                        <div className="min-w-0 border-l p-2.5">{r.you}</div>
                        <div className="min-w-0 border-l p-2.5">{r.them}</div>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Highlighted pills are shared between you and the founder.
                  </p>
                </Section>

                <Section
                  title="Email discovery & verification"
                  aside={
                    <Pill tone="success">
                      <BadgeCheck className="size-3" />
                      {f.verificationStatus}
                    </Pill>
                  }
                >
                  <div className="rounded-lg border p-4">
                    <p className="text-xs text-muted-foreground">
                      Predicted address · never contacted in sandbox mode
                    </p>
                    <p className="mt-1 font-mono text-sm font-medium break-all">{f.emailPattern}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Pattern confidence: {f.patternConfidence}
                    </p>
                  </div>
                  <ol className="mt-3 space-y-2.5">
                    <li className="rounded-lg border p-3">
                      <p className="text-sm font-medium">1 · Pattern permutation</p>
                      <ul className="mt-2 space-y-1.5">
                        {permutations.map((p) => (
                          <li
                            key={p.address}
                            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-xs"
                          >
                            <span className="min-w-0">
                              <span className="font-mono break-all">{p.address}</span>
                              <span className="ml-2 text-muted-foreground">{p.pattern}</span>
                            </span>
                            <span className="font-mono tabular-nums">{p.score}%</span>
                          </li>
                        ))}
                      </ul>
                    </li>
                    <li className="rounded-lg border p-3">
                      <p className="flex items-center gap-1.5 text-sm font-medium">
                        2 · DNS MX lookup <Check className="size-3.5 text-success" />
                      </p>
                      <p className="mt-1 font-mono text-xs break-all text-muted-foreground">
                        {host}. MX 1 {MX_HOSTS[f.mxProvider] ?? "mx." + host} → {f.mxProvider}
                      </p>
                    </li>
                    <li className="rounded-lg border p-3">
                      <p className="flex items-center gap-1.5 text-sm font-medium">
                        3 · SMTP handshake &amp; catch-all check{" "}
                        <Check className="size-3.5 text-success" />
                      </p>
                      <p className="mt-1 font-mono text-xs text-muted-foreground">
                        RCPT TO:&lt;{f.emailPattern}&gt; → 250 OK · random-address probe → 550 (not
                        catch-all)
                      </p>
                    </li>
                  </ol>
                  <p className="mt-2 text-xs text-muted-foreground">
                    DNS and SMTP results above are simulated for this demo — no network traffic is
                    sent to the founder's mail server.
                  </p>
                  <div className="mt-4">
                    <CostEstimator />
                  </div>
                </Section>

                <div className="sticky bottom-0 flex items-center gap-2 border-t bg-card px-6 py-4">
                  {f.custom && (
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label="Remove this startup"
                      onClick={() => {
                        removeStartup(f.id);
                        onClose();
                      }}
                    >
                      <Trash2 />
                    </Button>
                  )}
                  <Button variant="brand" className="flex-1" asChild>
                    <Link to="/studio" search={{ founder: f.id }} onClick={() => ensureDraft(f.id)}>
                      Generate Personalised Email <ArrowRight />
                    </Link>
                  </Button>
                </div>
              </>
            );
          })()}
      </SheetContent>
    </Sheet>
  );
}
