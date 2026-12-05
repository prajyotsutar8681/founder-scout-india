export type StartupDomain =
  "AI" | "Developer Tools" | "SaaS" | "FinTech" | "Consumer Tech" | "Deep Tech";

export type StartupStage = "Seed" | "Series A" | "Series B" | "Bootstrapped" | "Growth";

export interface FounderRecord {
  id: string;
  founderName: string;
  role: string;
  company: string;
  domain: StartupDomain;
  stage: StartupStage;
  city: string;
  website: string;
  linkedinSlug: string;
  founderBackground: {
    education: string[];
    previousCompanies: string[];
    interests: string[];
  };
  /** One line on what the company does. */
  building: string;
  /** Gerund phrase, e.g. "Building open-source Indic voice models". */
  recentHook: string;
  techTags: string[];
  emailPattern: string;
  patternConfidence: string;
  mxProvider: string;
  verificationStatus: string;
  custom?: boolean;
}

export interface ExtractedFacts {
  education: string[];
  companies: string[];
  skills: string[];
  domains: string[];
  projects: string[];
}

export type StagePreference =
  "Pre-Seed / Seed" | "Series A/B" | "Bootstrapped / Profitable" | "All";

export interface CandidateProfile {
  name: string;
  rawText: string;
  targetRole: string;
  stagePreference: StagePreference;
  hook: string;
  facts: ExtractedFacts;
}

export type CommonalityKind = "skill" | "domain" | "education" | "company" | "ethos" | "stage";

export interface Commonality {
  kind: CommonalityKind;
  label: string;
  value: string;
}

export type MatchEngine = "tfidf" | "minilm";

export interface MatchResult {
  founder: FounderRecord;
  score: number;
  similarity: number;
  overlap: number;
  commonalities: Commonality[];
  sharedSkills: string[];
  sharedDomains: string[];
}

export type EmailTone = "builder" | "tech" | "short";

export type OutreachStatus = "Drafted" | "Test Sent" | "Follow-up Due" | "Replied" | "Call Booked";

export interface SentSnapshot {
  at: number;
  to: string;
  subject: string;
  body: string;
}

export interface OutreachRecord {
  founderId: string;
  status: OutreachStatus;
  tone: EmailTone;
  subject: string;
  body: string;
  notes: string;
  createdAt: number;
  updatedAt: number;
  sends: SentSnapshot[];
  replies: { at: number; text: string }[];
}

export interface AppState {
  profile: CandidateProfile;
  customStartups: FounderRecord[];
  outreach: Record<string, OutreachRecord>;
  testEmail: string;
}
