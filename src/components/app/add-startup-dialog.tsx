import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DOMAINS, makeFounder, slugify, STAGES, websiteHost } from "@/data/indianStartups";
import { useStore } from "@/state/store";
import type { StartupDomain, StartupStage } from "@/types";

const schema = z.object({
  founderName: z.string().trim().min(2, "Founder name is required").max(80),
  role: z.string().trim().max(80),
  company: z.string().trim().min(1, "Company is required").max(80),
  city: z.string().trim().max(60),
  website: z
    .string()
    .trim()
    .max(200)
    .refine(
      (v) => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(websiteHost(v)),
      "Enter a website like acme.in",
    ),
  background: z.string().trim().max(300),
  techStack: z.string().trim().max(300),
  recentHook: z.string().trim().min(5, "Say what they're building").max(200),
});

const EMPTY = {
  founderName: "",
  role: "Founder & CEO",
  company: "",
  city: "Bengaluru",
  website: "",
  background: "",
  techStack: "",
  recentHook: "",
};

const list = (value: string) =>
  value
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);

export function AddStartupDialog() {
  const { addStartup } = useStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [domain, setDomain] = useState<StartupDomain>("AI");
  const [stage, setStage] = useState<StartupStage>("Seed");
  const [error, setError] = useState("");
  const set = (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the form");
      return;
    }
    const d = parsed.data;
    const hook = d.recentHook.replace(/[.\s]+$/, "");
    addStartup(
      makeFounder({
        id: `custom-${slugify(d.company)}-${slugify(d.founderName)}`,
        founderName: d.founderName,
        role: d.role || "Founder",
        company: d.company,
        domain,
        stage,
        city: d.city || "Remote",
        website: `https://${websiteHost(d.website)}`,
        education: [],
        previousCompanies: list(d.background),
        interests: [],
        building: hook,
        recentHook: hook,
        techTags: list(d.techStack),
        custom: true,
      }),
    );
    toast.success(`${d.company} added`, { description: "Ranked alongside the built-in founders." });
    setForm(EMPTY);
    setError("");
    setOpen(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setError("");
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <Plus /> Add Startup
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add a startup</DialogTitle>
          <DialogDescription>
            Saved in this browser and matched like any other founder.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="as-name">Founder name</Label>
              <Input id="as-name" value={form.founderName} onChange={set("founderName")} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="as-role">Role</Label>
              <Input id="as-role" value={form.role} onChange={set("role")} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="as-company">Company</Label>
              <Input id="as-company" value={form.company} onChange={set("company")} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="as-website">Website</Label>
              <Input
                id="as-website"
                value={form.website}
                onChange={set("website")}
                placeholder="acme.in"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="as-domain">Domain</Label>
              <Select value={domain} onValueChange={(v) => setDomain(v as StartupDomain)}>
                <SelectTrigger id="as-domain">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DOMAINS.map((d) => (
                    <SelectItem key={d} value={d}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="as-stage">Stage</Label>
              <Select value={stage} onValueChange={(v) => setStage(v as StartupStage)}>
                <SelectTrigger id="as-stage">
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
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="as-city">City</Label>
            <Input id="as-city" value={form.city} onChange={set("city")} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="as-hook">What they're building right now</Label>
            <Input
              id="as-hook"
              value={form.recentHook}
              onChange={set("recentHook")}
              placeholder="Building voice agents for clinics"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="as-stack">Tech stack (comma separated)</Label>
            <Input
              id="as-stack"
              value={form.techStack}
              onChange={set("techStack")}
              placeholder="Python, FastAPI, LLM"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="as-bg">Founder's past companies (comma separated)</Label>
            <Input
              id="as-bg"
              value={form.background}
              onChange={set("background")}
              placeholder="Flipkart, Razorpay"
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit">Add to database</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
