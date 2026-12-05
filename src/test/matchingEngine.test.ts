import { describe, expect, it } from "vitest";
import { INDIAN_STARTUPS } from "@/data/indianStartups";
import { SAMPLE_PROFILE } from "@/data/sampleProfile";
import { extractFacts } from "@/services/factExtractor";
import { rankFounders } from "@/services/matchingEngine";

describe("founder database", () => {
  it("ships at least 30 startups, each with a predicted email on its own domain", () => {
    expect(INDIAN_STARTUPS.length).toBeGreaterThanOrEqual(30);
    for (const f of INDIAN_STARTUPS) {
      expect(f.emailPattern).toMatch(/^[a-z]+@[a-z0-9.-]+\.[a-z]+$/);
      expect(f.website).toContain(f.emailPattern.split("@")[1]);
    }
    expect(new Set(INDIAN_STARTUPS.map((f) => f.id)).size).toBe(INDIAN_STARTUPS.length);
  });
});

describe("fact extraction", () => {
  it("pulls skills, education, internships and projects from the sample résumé", () => {
    const facts = extractFacts(SAMPLE_PROFILE.rawText);
    expect(facts.skills).toEqual(
      expect.arrayContaining(["React", "TypeScript", "Python", "FastAPI", "PostgreSQL"]),
    );
    expect(facts.education[0]).toContain("B.Tech");
    expect(facts.companies).toEqual(expect.arrayContaining(["Nimbus Labs", "CareScan Health"]));
    expect(facts.projects.some((p) => p.includes("InterviewPilot"))).toBe(true);
  });
});

describe("ranking", () => {
  const ranked = rankFounders(SAMPLE_PROFILE, INDIAN_STARTUPS);

  it("sorts founders by match score, highest first", () => {
    const scores = ranked.map((m) => m.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
    expect(Math.max(...scores)).toBeLessThanOrEqual(98);
  });

  it("ranks an AI-agent tooling founder above an unrelated consumer marketplace for an AI full-stack builder", () => {
    const position = (company: string) => ranked.findIndex((m) => m.founder.company === company);
    expect(position("Composio")).toBeLessThan(position("Urban Company"));
    expect(position("Composio")).toBeLessThan(10);
  });

  it("explains each match with the skills actually shared", () => {
    const composio = ranked.find((m) => m.founder.company === "Composio");
    expect(composio?.sharedSkills).toEqual(
      expect.arrayContaining(["Python", "FastAPI", "AI Agents"]),
    );
    expect(composio?.commonalities.some((c) => c.kind === "skill")).toBe(true);
  });

  it("uses supplied semantic similarities instead of the fallback when given", () => {
    const sims = INDIAN_STARTUPS.map((f) => (f.company === "Zoho" ? 0.9 : 0.1));
    const boosted = rankFounders(SAMPLE_PROFILE, INDIAN_STARTUPS, sims);
    const before = ranked.findIndex((m) => m.founder.company === "Zoho");
    const after = boosted.findIndex((m) => m.founder.company === "Zoho");
    expect(after).toBeLessThan(before);
  });
});
