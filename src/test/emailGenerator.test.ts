import { describe, expect, it } from "vitest";
import { INDIAN_STARTUPS } from "@/data/indianStartups";
import { SAMPLE_PROFILE } from "@/data/sampleProfile";
import { buildTestSend, countWords, generateEmail } from "@/services/emailGenerator";
import { rankFounders } from "@/services/matchingEngine";

const ranked = rankFounders(SAMPLE_PROFILE, INDIAN_STARTUPS);

describe("email generator", () => {
  it("keeps every Builder Proof draft under 85 words", () => {
    for (const match of ranked) {
      expect(countWords(generateEmail(SAMPLE_PROFILE, match, "builder").body)).toBeLessThan(85);
    }
  });

  it("writes the ultra-short note as exactly 3 lines plus a sign-off", () => {
    for (const match of ranked.slice(0, 10)) {
      const [note] = generateEmail(SAMPLE_PROFILE, match, "short").body.split("\n\n");
      expect(note?.split("\n")).toHaveLength(3);
    }
  });

  it("grounds the draft in the founder's hook and the candidate's own facts", () => {
    const match = ranked[0]!;
    const email = generateEmail(SAMPLE_PROFILE, match, "tech");
    expect(email.body).toContain(match.founder.company);
    expect(email.body.toLowerCase()).toContain(match.founder.recentHook.toLowerCase());
    expect(email.body).toContain(SAMPLE_PROFILE.name);
    expect(email.grounding.find((g) => g.label === "Hook")).toBeDefined();
  });
});

describe("sandbox safe-send", () => {
  const founder = ranked[0]!.founder;
  const draft = { founder, subject: "Hello", body: "Body" };

  it("always addresses the test email to the user's own inbox, never the founder", () => {
    const send = buildTestSend({ ...draft, testEmail: "me@example.com" });
    expect(send.to).toBe("me@example.com");
    expect(send.mailto.startsWith("mailto:me@example.com?")).toBe(true);
    expect(send.mailto).not.toContain(founder.emailPattern);
    expect(decodeURIComponent(send.mailto)).not.toContain(founder.emailPattern);
  });

  it("refuses the founder's address or an invalid address as test recipient", () => {
    expect(() => buildTestSend({ ...draft, testEmail: founder.emailPattern })).toThrow();
    expect(() => buildTestSend({ ...draft, testEmail: "not-an-email" })).toThrow();
  });
});
