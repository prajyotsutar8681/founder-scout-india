import { createFileRoute, Link } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { z } from "zod";
import { AddStartupDialog } from "@/components/app/add-startup-dialog";
import { EmptyState, PageHeader, Panel } from "@/components/app/bits";
import { FounderCard } from "@/components/app/founder-card";
import { FounderDrawer } from "@/components/app/founder-drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { CITIES, DOMAINS, STAGES } from "@/data/indianStartups";
import { hasProfileSignal } from "@/services/matchingEngine";
import { useStore } from "@/state/store";

const TITLE = "Matched Founders — ReachFoundry";
const DESCRIPTION =
  "Indian startup founders ranked by how closely their background and product overlap with your profile.";

const searchSchema = z.object({
  q: z.string().catch("").default(""),
  domain: z.string().catch("").default(""),
  stage: z.string().catch("").default(""),
  city: z.string().catch("").default(""),
  min: z.number().catch(0).default(0),
  profile: z.string().catch("").default(""),
});

export const Route = createFileRoute("/founders")({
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
  component: FoundersPage,
});

const ALL = "all";

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? "" : v)}>
      <SelectTrigger aria-label={label} className="h-9 w-full bg-card sm:w-36">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>All {label.toLowerCase()}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o} value={o}>
            {o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function FoundersPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { state, matches, matchById, hydrated, engine, ensureDraft } = useStore();
  const hasProfile = hasProfileSignal(state.profile);
  const min = Math.max(0, Math.min(95, Math.round(search.min)));

  const update = (patch: Partial<typeof search>) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });

  const q = search.q.trim().toLowerCase();
  const cities = [...new Set([...CITIES, ...matches.map((m) => m.founder.city)])];
  const visible = matches.filter(({ founder: f, score }) => {
    if (search.domain && f.domain !== search.domain) return false;
    if (search.stage && f.stage !== search.stage) return false;
    if (search.city && f.city !== search.city) return false;
    if (hasProfile && score < min) return false;
    if (!q) return true;
    return [f.founderName, f.company, f.role, f.building, ...f.techTags]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });
  const filtered = Boolean(q || search.domain || search.stage || search.city || min);

  return (
    <>
      <PageHeader
        step="Matched Founders"
        title="Find the right people"
        description={
          hasProfile
            ? `${matches.length} founders ranked against your profile using ${engine.status === "ready" ? "MiniLM sentence embeddings" : "TF-IDF similarity"} plus skill, domain and background overlap.`
            : "Browse the founder database. Add your background to rank it for you."
        }
        actions={<AddStartupDialog />}
      />

      {hydrated && !hasProfile && (
        <Panel className="mb-4 flex flex-wrap items-center justify-between gap-3 border-brand/20 bg-brand-soft px-4 py-3">
          <p className="text-sm">Match scores appear once you add your background.</p>
          <Button size="sm" variant="brand" asChild>
            <Link to="/">Add your profile</Link>
          </Button>
        </Panel>
      )}

      <Panel className="mb-5 p-3">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search.q}
              onChange={(e) => update({ q: e.target.value.slice(0, 80) })}
              placeholder="Search name, company, stack"
              aria-label="Search founders"
              className="h-9 bg-card pl-9"
            />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <FilterSelect
              label="Domains"
              value={search.domain}
              options={DOMAINS}
              onChange={(domain) => update({ domain })}
            />
            <FilterSelect
              label="Stages"
              value={search.stage}
              options={STAGES}
              onChange={(stage) => update({ stage })}
            />
            <FilterSelect
              label="Cities"
              value={search.city}
              options={cities}
              onChange={(city) => update({ city })}
            />
          </div>
          <div className="flex items-center gap-3 lg:w-56">
            <span className="shrink-0 text-xs text-muted-foreground">
              Min match <span className="font-mono text-foreground tabular-nums">{min}%</span>
            </span>
            <Slider
              aria-label="Minimum match score"
              min={0}
              max={95}
              step={5}
              value={[min]}
              disabled={!hasProfile}
              onValueChange={(v) => update({ min: v[0] ?? 0 })}
            />
          </div>
        </div>
      </Panel>

      {!hydrated ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-56 rounded-lg" />
          ))}
        </div>
      ) : visible.length ? (
        <>
          <p className="mb-3 text-xs text-muted-foreground" data-testid="result-count">
            Showing {visible.length} of {matches.length} founders
            {hasProfile ? ", best match first" : ""}
          </p>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visible.map((m) => (
              <FounderCard
                key={m.founder.id}
                match={m}
                onView={() =>
                  void navigate({ to: ".", search: (prev) => ({ ...prev, profile: m.founder.id }) })
                }
                onDraft={() => ensureDraft(m.founder.id)}
              />
            ))}
          </div>
        </>
      ) : (
        <EmptyState
          title="No founders match these filters"
          body="Loosen a filter or lower the minimum match score."
          action={
            filtered ? (
              <Button
                variant="outline"
                onClick={() => void navigate({ to: ".", search: { profile: "" }, replace: true })}
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      )}

      <FounderDrawer
        match={search.profile ? matchById.get(search.profile) : undefined}
        onClose={() => void navigate({ to: ".", search: (prev) => ({ ...prev, profile: "" }) })}
      />
    </>
  );
}
