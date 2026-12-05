import { z } from "zod";
import type { CandidateProfile, EmailTone, FounderRecord, MatchResult } from "@/types";
import { tokenize } from "./matchingEngine";

export const TONES: { id: EmailTone; label: string; hint: string }[] = [
  { id: "builder", label: "Builder Proof", hint: "Recommended · under 85 words" },
  { id: "tech", label: "Shared Tech & Domain", hint: "Stack and domain overlap" },
  { id: "short", label: "Ultra-Short Note", hint: "3 lines" },
];

export const BUILDER_PROOF_MAX_WORDS = 85;

export interface GroundingFact {
  label: string;
  value: string;
}

export interface GeneratedEmail {
  subject: string;
  subjectAlternatives: string[];
  body: string;
  grounding: GroundingFact[];
}

export function countWords(text: string): number {
  return (text.trim().match(/\S+/g) ?? []).length;
}

function lowerFirst(s: string): string {
  return s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
}

function clipWords(s: string, max: number): string {
  const words = s.split(/\s+/);
  if (words.length <= max) return s.replace(/[.,;:]+$/, "");
  return words
    .slice(0, max)
    .join(" ")
    .replace(/[.,;:]+$/, "")
    .replace(/\s+(and|with|using|for|a|an|the|of|by|,)$/i, "");
}

function joinList(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1] ?? ""}`;
}

function article(word: string): string {
  return /^[aeiou]/i.test(word) ? "an" : "a";
}

const VERB_START = /^(built|developed|created|shipped|launched|designed|engineered|founded|led)\b/i;

/** Picks the proof-of-work line that overlaps most with what the founder is building. */
function pickProject(profile: CandidateProfile, founder: FounderRecord): string {
  const target = new Set(
    tokenize(`${founder.techTags.join(" ")} ${founder.recentHook} ${founder.building}`),
  );
  let best = "";
  let bestScore = -1;
  for (const p of profile.facts.projects) {
    const score = tokenize(p).filter((t) => target.has(t)).length;
    if (score > bestScore) {
      best = p;
      bestScore = score;
    }
  }
  return best;
}

function projectSentence(project: string, maxWords: number): string {
  if (!project) return "";
  const clipped = clipWords(project, maxWords);
  return VERB_START.test(clipped) ? `I ${lowerFirst(clipped)}.` : `Recent work: ${clipped}.`;
}

function sentence(s: string): string {
  const t = s.trim();
  if (!t) return "";
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

/**
 * Template-based, fully grounded email generation: every clause is built from an extracted
 * profile fact or a field on the founder record, so nothing can be hallucinated.
 */
export function generateEmail(
  profile: CandidateProfile,
  match: MatchResult,
  tone: EmailTone,
): GeneratedEmail {
  const founder = match.founder;
  const first = founder.founderName.split(/\s+/)[0] ?? founder.founderName;
  const name = profile.name.trim() || "A builder";
  const role = (profile.targetRole.split("/")[0] ?? profile.targetRole).trim() || "Engineer";
  const skills = (match.sharedSkills.length ? match.sharedSkills : profile.facts.skills).slice(
    0,
    3,
  );
  const skillText = joinList(skills);
  const hook = lowerFirst(founder.recentHook);
  const project = pickProject(profile, founder);
  const advantage = sentence(profile.hook);
  const shared = match.commonalities.find((c) => c.kind === "education" || c.kind === "company");
  const domainText = match.sharedDomains[0] ?? founder.domain;

  const grounding: GroundingFact[] = [];
  if (skills.length) grounding.push({ label: "Matched", value: skills.join(" + ") });
  grounding.push({ label: "Hook", value: clipWords(founder.recentHook, 8) });
  if (project && tone !== "short") grounding.push({ label: "Proof", value: clipWords(project, 5) });
  if (advantage && tone !== "tech")
    grounding.push({ label: "Angle", value: clipWords(profile.hook, 8) });
  if (shared && tone === "tech") grounding.push({ label: "Shared", value: shared.value });

  let body: string;
  let subject: string;
  let subjectAlternatives: string[];

  if (tone === "builder") {
    const variants = [18, 12, 8, 0].flatMap((projectWords) =>
      [true, false].map((withAside) =>
        [
          `Hi ${first},`,
          `Saw that ${founder.company} is ${hook}${withAside ? " — exactly the kind of problem I like building on" : ""}.`,
          [`I'm ${name}.`, advantage, projectWords ? projectSentence(project, projectWords) : ""]
            .filter(Boolean)
            .join(" "),
          `Could I send a 2-minute Loom on how I'd contribute as ${article(role)} ${role} at ${founder.company}?`,
          name,
        ].join("\n\n"),
      ),
    );
    body =
      variants.find((v) => countWords(v) < BUILDER_PROOF_MAX_WORDS) ??
      variants[variants.length - 1] ??
      "";
    subject = `${role} who ships — for ${founder.company}`;
    subjectAlternatives = [
      skills.length
        ? `${skills.slice(0, 2).join(" + ")} builder → ${founder.company}`
        : `Builder → ${founder.company}`,
      `2-min Loom for ${first}?`,
    ];
  } else if (tone === "tech") {
    body = [
      `Hi ${first},`,
      `I've been following ${founder.company} — especially how you're ${hook}.`,
      [
        skillText
          ? `That overlaps with what I build day to day: ${skillText}, mostly in ${domainText}.`
          : `That overlaps with the ${domainText} work I do day to day.`,
        projectSentence(project, 22),
        shared ? `We also share ${shared.value}.` : "",
      ]
        .filter(Boolean)
        .join(" "),
      `I'm looking for ${article(role)} ${role} role and would love to bring that to ${founder.company}. Open to a 15-minute chat this week? Happy to send a short write-up of ideas first if that's easier.`,
      `Best,\n${name}`,
    ].join("\n\n");
    subject = skills.length
      ? `${skills.slice(0, 2).join(" + ")} overlap with ${founder.company}`
      : `${domainText} overlap with ${founder.company}`;
    subjectAlternatives = [
      `Ideas for ${founder.company}'s ${domainText} roadmap`,
      `${first} — ${role} with your stack`,
    ];
  } else {
    body = [
      `Hi ${first} — saw ${founder.company} is ${hook}.`,
      advantage
        ? `${advantage}${skillText ? ` Stack: ${skillText}.` : ""}`
        : skillText
          ? `I build with ${skillText}.`
          : `I build in ${domainText}.`,
      `Open to a 10-minute chat about ${article(role)} ${role} role?`,
    ].join("\n");
    body += `\n\n— ${name}`;
    subject = `Quick note from ${article(role)} ${role}`;
    subjectAlternatives = [`${first}, 10 minutes?`, `${founder.company} × ${name}`];
  }

  return { subject, subjectAlternatives, body, grounding };
}

export function emailStats(body: string) {
  const words = countWords(body);
  const readSeconds = Math.max(1, Math.round((words / 230) * 60));
  const replyLabel =
    words === 0
      ? "Empty draft"
      : words <= 90
        ? "High reply probability"
        : words <= 140
          ? "Medium reply probability"
          : "Low reply probability — trim it";
  const level: "high" | "medium" | "low" =
    words > 0 && words <= 90 ? "high" : words <= 140 ? "medium" : "low";
  return { words, readSeconds, replyLabel, level };
}

export const testEmailSchema = z.string().trim().max(255).pipe(z.email());

export interface TestSend {
  to: string;
  subject: string;
  body: string;
  mailto: string;
}

/**
 * Sandbox safe-send: the recipient is ALWAYS the user's own test address.
 * The founder's predicted address is never used as a recipient.
 */
export function buildTestSend(input: {
  testEmail: string;
  founder: FounderRecord;
  subject: string;
  body: string;
}): TestSend {
  const to = testEmailSchema.parse(input.testEmail);
  if (to.toLowerCase() === input.founder.emailPattern.toLowerCase()) {
    throw new Error("Sandbox mode: the test recipient cannot be the founder's address.");
  }
  const subject = `[TEST · ${input.founder.founderName}, ${input.founder.company}] ${input.subject}`;
  const body = `${input.body}\n\n---\nSandbox test from ReachFoundry. Intended for ${input.founder.founderName} (${input.founder.company}) — not sent to the founder.`;
  const mailto = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return { to, subject, body, mailto };
}

const REPLIES = [
  "Thanks for the note — the project looks solid. Send the Loom over and loop in our hiring lead.",
  "Appreciate the short email. We're not hiring for this right now, but share your GitHub and I'll keep you in mind.",
  "Nice work. Can you do a 20-minute call on Thursday? Send a couple of slots.",
];

export function simulatedReply(founder: FounderRecord, seed: number): string {
  const first = founder.founderName.split(/\s+/)[0] ?? "";
  return `${REPLIES[seed % REPLIES.length] ?? REPLIES[0]}\n\n— ${first} (simulated reply)`;
}
