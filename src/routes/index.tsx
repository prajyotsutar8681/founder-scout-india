import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, FileUp, MailCheck, Sparkles, Wand2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Panel } from "@/components/app/bits";
import { TagEditor } from "@/components/app/tag-editor";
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
import { Textarea } from "@/components/ui/textarea";
import { INDIAN_STARTUPS } from "@/data/indianStartups";
import { SAMPLE_PROFILE } from "@/data/sampleProfile";
import { extractFacts, extractName } from "@/services/factExtractor";
import { hasProfileSignal } from "@/services/matchingEngine";
import { useStore } from "@/state/store";
import type { ExtractedFacts, StagePreference } from "@/types";

const TITLE = "Your Profile — ReachFoundry";
const DESCRIPTION =
  "Upload or paste your résumé and ReachFoundry extracts the facts used to match you with Indian startup founders.";

export const Route = createFileRoute("/")({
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
  component: ProfilePage,
});

const ROLE_SUGGESTIONS = [
  "Founding Engineer / Full-Stack Intern",
  "AI/ML Engineer",
  "Product & Growth",
];
const STAGES: StagePreference[] = [
  "Pre-Seed / Seed",
  "Series A/B",
  "Bootstrapped / Profitable",
  "All",
];
const MAX_RESUME_CHARS = 20_000;

const FACT_GROUPS: {
  key: keyof ExtractedFacts;
  label: string;
  placeholder: string;
  long?: boolean;
}[] = [
  {
    key: "education",
    label: "Education & College",
    placeholder: "Add degree or college",
    long: true,
  },
  { key: "companies", label: "Past Companies / Internships", placeholder: "Add company" },
  { key: "skills", label: "Core Technical Skills", placeholder: "Add skill" },
  { key: "domains", label: "Domains & Interests", placeholder: "Add domain" },
  { key: "projects", label: "Key Proof-of-Work Projects", placeholder: "Add project", long: true },
];

function ProfilePage() {
  const { state, setProfile, hydrated } = useStore();
  const navigate = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const profile = state.profile;
  const ready = hasProfileSignal(profile);

  const applyText = (text: string) => {
    const rawText = text.slice(0, MAX_RESUME_CHARS);
    const facts = extractFacts(rawText);
    setProfile({ rawText, facts, name: extractName(rawText) || profile.name });
    return facts;
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (!/\.(txt|pdf)$/i.test(file.name)) {
      toast.error("Please upload a .txt or .pdf file");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("That file is larger than 8 MB");
      return;
    }
    setReading(true);
    try {
      const { readResumeFile } = await import("@/services/resumeParser");
      const text = await readResumeFile(file);
      if (!text) {
        toast.error("No text found in that file", {
          description: "Scanned PDFs have no text layer — paste the text instead.",
        });
        return;
      }
      const facts = applyText(text);
      toast.success(`Read ${file.name}`, {
        description: `${facts.skills.length} skills and ${facts.projects.length} projects found.`,
      });
    } catch (error) {
      console.error(error);
      toast.error("Couldn't read that file", {
        description: "Try pasting the résumé text instead.",
      });
    } finally {
      setReading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const findFounders = () => {
    const facts = ready ? profile.facts : applyText(profile.rawText);
    const total = facts.skills.length + facts.domains.length + facts.projects.length;
    if (!total) {
      toast.error("Add your background first", {
        description: "Upload, paste, or load the sample profile.",
      });
      return;
    }
    void navigate({ to: "/founders" });
  };

  return (
    <>
      <section className="relative mb-8 overflow-hidden rounded-3xl border bg-background shadow-card">
        <div aria-hidden className="bg-grid absolute inset-0" />
        <div aria-hidden className="glow-hero absolute inset-0 opacity-80" />
        <div className="relative grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0">
            <p className="mb-4 flex items-center gap-2 text-sm font-semibold">
              <span className="size-2 rounded-full bg-brand" aria-hidden />
              Cold outreach for Indian startup roles
            </p>
            <h1 className="font-display text-3xl leading-[1.15] font-extrabold uppercase sm:text-4xl lg:text-5xl">
              Find founders.
              <br />
              <span className="mt-1 inline-block rounded-xl bg-gradient-brand px-3 py-0.5 text-brand-foreground">
                Match your CV.
              </span>
              <br />
              Send safely.
            </h1>
            <p className="mt-5 max-w-xl text-sm text-muted-foreground sm:text-base">
              Add your background and ReachFoundry ranks {INDIAN_STARTUPS.length} Indian startup
              founders by real overlap, then drafts emails built only from facts. Everything runs in
              your browser.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                variant="brand"
                size="lg"
                onClick={() => {
                  setProfile(SAMPLE_PROFILE);
                  toast.success("Sample candidate loaded", {
                    description: "Aarav Mehta — Full-Stack & AI Engineer.",
                  });
                }}
              >
                <Sparkles /> Load Sample Candidate Profile
              </Button>
              <Button variant="outline" size="lg" asChild>
                <a href="#background">Add my own</a>
              </Button>
            </div>
            <dl className="mt-8 grid max-w-lg grid-cols-3 gap-4 border-t pt-5">
              {[
                [String(INDIAN_STARTUPS.length), "founders in the database"],
                ["0", "API keys or sign-ups"],
                ["100%", "sandboxed sending"],
              ].map(([value, label]) => (
                <div key={label}>
                  <dd className="font-display text-xl font-bold text-brand sm:text-2xl">{value}</dd>
                  <dt className="mt-1 text-xs text-muted-foreground">{label}</dt>
                </div>
              ))}
            </dl>
          </div>
          <div aria-hidden className="relative hidden size-64 items-center justify-center lg:flex">
            <span className="absolute inset-0 rounded-full border-2 border-brand/25" />
            <span className="absolute inset-6 rounded-full border-4 border-brand" />
            <span className="absolute inset-14 rounded-full bg-brand-soft" />
            <MailCheck className="relative size-24 text-brand" strokeWidth={1.5} />
          </div>
        </div>
      </section>

      <div id="background" className="mb-5 scroll-mt-20">
        <h2 className="font-display text-xl font-extrabold uppercase">Add your background</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Everything is parsed in your browser. Extracted facts are the only inputs to matching and
          emails, so edit them until they're right.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-5">
          <Panel className="p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="resume" className="text-sm font-semibold">
                Résumé or LinkedIn bio
              </Label>
              <div className="flex gap-2">
                <input
                  ref={fileInput}
                  type="file"
                  accept=".txt,.pdf,text/plain,application/pdf"
                  className="sr-only"
                  aria-label="Upload résumé file"
                  onChange={(e) => void onFile(e.target.files?.[0])}
                />
                <Button
                  variant="outline"
                  size="sm"
                  disabled={reading}
                  onClick={() => fileInput.current?.click()}
                >
                  <FileUp /> {reading ? "Reading…" : "Upload .txt / .pdf"}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!profile.rawText.trim()}
                  onClick={() => {
                    const facts = applyText(profile.rawText);
                    toast.success("Facts extracted", {
                      description: `${facts.skills.length} skills, ${facts.projects.length} projects.`,
                    });
                  }}
                >
                  <Wand2 /> Extract facts
                </Button>
              </div>
            </div>
            <Textarea
              id="resume"
              value={profile.rawText}
              onChange={(e) => setProfile({ rawText: e.target.value.slice(0, MAX_RESUME_CHARS) })}
              placeholder="Paste your résumé text or LinkedIn bio here, then press “Extract facts”…"
              className="min-h-72 resize-y font-mono text-xs leading-relaxed"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              {hydrated ? profile.rawText.length.toLocaleString("en-IN") : 0} /{" "}
              {MAX_RESUME_CHARS.toLocaleString("en-IN")} characters · never uploaded anywhere
            </p>
          </Panel>

          <Panel className="p-5">
            <h2 className="font-display text-sm font-bold text-brand uppercase">
              Quick calibration
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Three inputs that steer ranking and email wording.
            </p>
            <div className="mt-4 grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="name">Your name</Label>
                <Input
                  id="name"
                  value={profile.name}
                  maxLength={80}
                  onChange={(e) => setProfile({ name: e.target.value })}
                  placeholder="Used to sign emails"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="role">Target role / goal</Label>
                <Input
                  id="role"
                  value={profile.targetRole}
                  maxLength={80}
                  onChange={(e) => setProfile({ targetRole: e.target.value })}
                />
                <div className="flex flex-wrap gap-1.5">
                  {ROLE_SUGGESTIONS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setProfile({ targetRole: r })}
                      className={`rounded-full border px-2 py-0.5 text-xs transition-colors ${profile.targetRole === r ? "border-brand/30 bg-brand-soft text-brand" : "text-muted-foreground hover:bg-secondary"}`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="stage">Preferred startup stage</Label>
                <Select
                  value={profile.stagePreference}
                  onValueChange={(v) => setProfile({ stagePreference: v as StagePreference })}
                >
                  <SelectTrigger id="stage">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STAGES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="hook">Unfair advantage / one-line hook</Label>
                <Input
                  id="hook"
                  value={profile.hook}
                  maxLength={140}
                  onChange={(e) => setProfile({ hook: e.target.value })}
                  placeholder="e.g. Shipped 4 full-stack AI apps used by real users"
                />
              </div>
            </div>
          </Panel>
        </div>

        <Panel className="flex flex-col p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-bold text-brand uppercase">
                Extracted facts
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Remove anything wrong, add anything missing. Emails only ever quote what's listed
                here.
              </p>
            </div>
          </div>
          <div className="mt-5 flex flex-1 flex-col gap-5">
            {FACT_GROUPS.map((g) => (
              <TagEditor
                key={g.key}
                label={g.label}
                placeholder={g.placeholder}
                long={g.long ?? false}
                values={profile.facts[g.key]}
                onChange={(next) => setProfile({ facts: { ...profile.facts, [g.key]: next } })}
              />
            ))}
          </div>
          <div className="relative mt-6 overflow-hidden rounded-2xl bg-gradient-brand p-5 text-center text-brand-foreground">
            <span
              aria-hidden
              className="absolute -right-10 -bottom-16 size-40 rounded-full bg-brand-glow/70"
            />
            <div className="relative">
              <h3 className="font-display text-sm font-extrabold uppercase">
                Ready to meet your matches?
              </h3>
              <p className="mx-auto mt-1.5 max-w-sm text-sm">
                Your profile is compared with every founder using in-browser embeddings.
              </p>
              <Button
                variant="ink"
                size="lg"
                className="mt-4 w-full sm:w-auto"
                onClick={findFounders}
              >
                Find Matching Indian Founders <ArrowRight />
              </Button>
            </div>
          </div>
        </Panel>
      </div>
    </>
  );
}
