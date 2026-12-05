import type {
  CandidateProfile,
  Commonality,
  FounderRecord,
  MatchResult,
  StartupDomain,
  StartupStage,
} from "@/types";

/* ------------------------------------------------------------------ */
/* Text preparation                                                    */
/* ------------------------------------------------------------------ */

const STOPWORDS = new Set(
  "a an and are as at be but by for from has have i in is it its of on or that the their this to was were will with you your we our my me they them he she who what which how using used use built build building based into across over more most via per than so if not no up out about can also new".split(
    " ",
  ),
);

export function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[a-z][a-z0-9+#.]*[a-z0-9+#]|[a-z]/g) ?? []).filter(
    (t) => t.length > 1 && !STOPWORDS.has(t),
  );
}

export function profileText(profile: CandidateProfile): string {
  const f = profile.facts;
  return [
    profile.targetRole,
    profile.hook,
    f.skills.join(", "),
    f.domains.join(", "),
    f.projects.join(". "),
    f.education.join(". "),
    f.companies.join(", "),
  ]
    .filter(Boolean)
    .join(". ");
}

export function founderText(f: FounderRecord): string {
  return [
    `${f.founderName}, ${f.role} at ${f.company}`,
    `${f.domain} startup, ${f.stage}, ${f.city}`,
    f.building,
    f.recentHook,
    `Tech: ${f.techTags.join(", ")}`,
    `Background: ${[...f.founderBackground.education, ...f.founderBackground.previousCompanies].join(", ")}`,
    `Interests: ${f.founderBackground.interests.join(", ")}`,
  ].join(". ");
}

export function hasProfileSignal(profile: CandidateProfile): boolean {
  const f = profile.facts;
  return (
    f.skills.length +
      f.domains.length +
      f.projects.length +
      f.education.length +
      f.companies.length >
    0
  );
}

/* ------------------------------------------------------------------ */
/* TF-IDF cosine similarity (instant deterministic fallback)           */
/* ------------------------------------------------------------------ */

export function cosine(a: readonly number[], b: readonly number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    dot += x * y;
    na += x * x;
    nb += y * y;
  }
  return na === 0 || nb === 0 ? 0 : dot / Math.sqrt(na * nb);
}

export function tfidfSimilarities(query: string, docs: string[]): number[] {
  const docTokens = docs.map(tokenize);
  const df = new Map<string, number>();
  for (const tokens of docTokens) for (const t of new Set(tokens)) df.set(t, (df.get(t) ?? 0) + 1);
  const n = docs.length || 1;
  const idf = (t: string) => Math.log((n + 1) / ((df.get(t) ?? 0) + 1)) + 1;

  const vector = (tokens: string[]) => {
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
    const v = new Map<string, number>();
    for (const [t, c] of tf) v.set(t, (1 + Math.log(c)) * idf(t));
    return v;
  };
  const q = vector(tokenize(query));
  let qNorm = 0;
  for (const w of q.values()) qNorm += w * w;

  return docTokens.map((tokens) => {
    const d = vector(tokens);
    let dot = 0;
    let dNorm = 0;
    for (const [t, w] of d) {
      dNorm += w * w;
      const qw = q.get(t);
      if (qw) dot += qw * w;
    }
    return qNorm === 0 || dNorm === 0 ? 0 : dot / Math.sqrt(qNorm * dNorm);
  });
}

/* ------------------------------------------------------------------ */
/* Keyword / entity overlap                                            */
/* ------------------------------------------------------------------ */

const ALIASES: Record<string, string> = {
  postgres: "postgresql",
  js: "javascript",
  ts: "typescript",
  llms: "llm",
  ml: "machinelearning",
  agents: "aiagents",
  nodejs: "node",
  nextjs: "next",
  restapis: "apis",
  api: "apis",
  opensource: "opensource",
};

export function normalizeTerm(term: string): string {
  const key = term.toLowerCase().replace(/[^a-z0-9+#]/g, "");
  return ALIASES[key] ?? key;
}

const DOMAIN_MAP: Record<string, { categories: StartupDomain[]; keywords: string[] }> = {
  "AI / LLMs": {
    categories: ["AI"],
    keywords: ["llm", "ai agents", "generative ai", "nlp", "voice ai"],
  },
  "Developer Tools": {
    categories: ["Developer Tools"],
    keywords: ["developer", "apis", "open source"],
  },
  "Healthcare AI": { categories: [], keywords: ["health", "medical"] },
  "Computer Vision": { categories: [], keywords: ["computer vision", "imaging"] },
  FinTech: { categories: ["FinTech"], keywords: ["payments", "investing", "upi"] },
  SaaS: { categories: ["SaaS"], keywords: ["saas"] },
  "EdTech & Hiring": {
    categories: [],
    keywords: ["mentorship", "careers", "learning", "students"],
  },
  "Open Source": { categories: [], keywords: ["open source", "open-source"] },
  "Consumer Apps": {
    categories: ["Consumer Tech"],
    keywords: ["consumer", "marketplace", "creator"],
  },
  "Data Infrastructure": {
    categories: [],
    keywords: ["data engineering", "data pipeline", "data infrastructure"],
  },
  Hackathons: { categories: [], keywords: ["hackathon", "student builders", "young builders"] },
};

const STAGE_PREF: Record<string, StartupStage[]> = {
  "Pre-Seed / Seed": ["Seed"],
  "Series A/B": ["Series A", "Series B"],
  "Bootstrapped / Profitable": ["Bootstrapped"],
};

const BUILDER_RE = /open[- ]source|builder|side project|hackathon|indie|student|ship/i;

function core(value: string): string {
  return value
    .replace(/^PhD,\s*/i, "")
    .replace(/\s*\(.*\)\s*/g, "")
    .trim()
    .toLowerCase();
}

export function findCommonalities(profile: CandidateProfile, founder: FounderRecord) {
  const commonalities: Commonality[] = [];
  const facts = profile.facts;

  const founderSkills = new Map(founder.techTags.map((t) => [normalizeTerm(t), t]));
  const sharedSkills = facts.skills.filter((s) => founderSkills.has(normalizeTerm(s)));
  if (sharedSkills.length) {
    commonalities.push({
      kind: "skill",
      label: "Shared skills",
      value: sharedSkills.slice(0, 3).join(" + "),
    });
  }

  const haystack = founderText(founder).toLowerCase();
  const sharedDomains = facts.domains.filter((d) => {
    const mapped = DOMAIN_MAP[d];
    if (mapped) {
      return (
        mapped.categories.includes(founder.domain) ||
        mapped.keywords.some((k) => haystack.includes(k))
      );
    }
    return tokenize(d).some((t) => t.length > 2 && haystack.includes(t));
  });
  if (sharedDomains.length) {
    commonalities.push({
      kind: "domain",
      label: "Domain overlap",
      value: sharedDomains.slice(0, 2).join(" · "),
    });
  }

  const eduText = facts.education.join(" | ").toLowerCase();
  const sharedEdu = founder.founderBackground.education.find(
    (e) => core(e).length > 3 && eduText.includes(core(e)),
  );
  if (sharedEdu)
    commonalities.push({ kind: "education", label: "Same alma mater", value: sharedEdu });

  const companyText = facts.companies.join(" | ").toLowerCase();
  const sharedCompany = founder.founderBackground.previousCompanies.find(
    (c) => core(c).length > 2 && companyText.includes(core(c)),
  );
  if (sharedCompany)
    commonalities.push({ kind: "company", label: "Shared employer", value: core(sharedCompany) });

  const founderBuilder = BUILDER_RE.test(
    `${founder.founderBackground.interests.join(" ")} ${founder.techTags.join(" ")}`,
  );
  const candidateBuilder = facts.projects.length >= 2;
  const ethos = founderBuilder && candidateBuilder;
  if (ethos) {
    const openSource =
      /open[- ]source/i.test(haystack) &&
      [...facts.skills, ...facts.domains].some((s) => /open source/i.test(s));
    commonalities.push({
      kind: "ethos",
      label: "Builder ethos",
      value: openSource ? "Open-source builder" : `${facts.projects.length} shipped projects`,
    });
  }

  const preferred = STAGE_PREF[profile.stagePreference];
  const stageHit = preferred ? preferred.includes(founder.stage) : false;
  if (stageHit)
    commonalities.push({ kind: "stage", label: "Preferred stage", value: founder.stage });
  const stageScore = preferred ? (stageHit ? 1 : 0) : 0.5;

  const overlap =
    0.45 * Math.min(1, sharedSkills.length / 3) +
    0.25 * Math.min(1, sharedDomains.length / 2) +
    0.1 * (sharedEdu || sharedCompany ? 1 : 0) +
    0.1 * (ethos ? 1 : 0) +
    0.1 * stageScore;

  return { commonalities, sharedSkills, sharedDomains, overlap };
}

/* ------------------------------------------------------------------ */
/* Ranking                                                             */
/* ------------------------------------------------------------------ */

/** Blends normalised text similarity (0–1) with entity overlap (0–1) into a 50–98% score. */
export function combineScore(similarity01: number, overlap01: number): number {
  const blend = 0.5 * similarity01 + 0.5 * overlap01;
  return Math.round(50 + 48 * Math.max(0, Math.min(1, blend)));
}

/**
 * Ranks founders for a candidate. Pass `similarities` (one cosine per founder, e.g. from MiniLM
 * embeddings) to use semantic similarity; otherwise the TF-IDF fallback is used.
 */
export function rankFounders(
  profile: CandidateProfile,
  founders: FounderRecord[],
  similarities?: readonly number[],
): MatchResult[] {
  if (!hasProfileSignal(profile)) {
    return founders.map((founder) => ({
      founder,
      score: 0,
      similarity: 0,
      overlap: 0,
      commonalities: [],
      sharedSkills: [],
      sharedDomains: [],
    }));
  }
  const sims =
    similarities && similarities.length === founders.length
      ? similarities
      : tfidfSimilarities(profileText(profile), founders.map(founderText));
  const min = Math.min(...sims);
  const max = Math.max(...sims);
  const range = max - min;

  return founders
    .map((founder, i) => {
      const similarity = sims[i] ?? 0;
      const normalised = range > 1e-9 ? (similarity - min) / range : 0.5;
      const c = findCommonalities(profile, founder);
      return {
        founder,
        similarity,
        overlap: c.overlap,
        score: combineScore(normalised, c.overlap),
        commonalities: c.commonalities,
        sharedSkills: c.sharedSkills,
        sharedDomains: c.sharedDomains,
      };
    })
    .sort((a, b) => b.score - a.score || a.founder.company.localeCompare(b.founder.company));
}

/* ------------------------------------------------------------------ */
/* In-browser sentence embeddings (Transformers.js, all-MiniLM-L6-v2)  */
/* ------------------------------------------------------------------ */

export const EMBEDDING_MODEL = "Xenova/all-MiniLM-L6-v2";

type Extractor = (
  texts: string[],
  options: { pooling: "mean"; normalize: boolean },
) => Promise<{ tolist: () => number[][] }>;

let extractorPromise: Promise<Extractor> | null = null;
const embeddingCache = new Map<string, number[]>();

/** Lazily loads the model. Browser only — never call during server rendering. */
function getExtractor(onProgress?: (percent: number) => void): Promise<Extractor> {
  if (!extractorPromise) {
    extractorPromise = (async () => {
      const tf = await import("@huggingface/transformers");
      tf.env.allowLocalModels = false;
      const createPipeline = tf.pipeline as unknown as (
        task: string,
        model: string,
        options: Record<string, unknown>,
      ) => Promise<Extractor>;
      return createPipeline("feature-extraction", EMBEDDING_MODEL, {
        dtype: "q8",
        progress_callback: (p: { status?: string; progress?: number }) => {
          if (p.status === "progress" && typeof p.progress === "number")
            onProgress?.(Math.round(p.progress));
        },
      });
    })().catch((error: unknown) => {
      extractorPromise = null;
      throw error;
    });
  }
  return extractorPromise;
}

export async function embedTexts(
  texts: string[],
  onProgress?: (percent: number) => void,
): Promise<number[][]> {
  const missing = [...new Set(texts.filter((t) => !embeddingCache.has(t)))];
  if (missing.length) {
    const extractor = await getExtractor(onProgress);
    for (let i = 0; i < missing.length; i += 8) {
      const batch = missing.slice(i, i + 8);
      const vectors = (await extractor(batch, { pooling: "mean", normalize: true })).tolist();
      batch.forEach((text, j) => {
        const v = vectors[j];
        if (v) embeddingCache.set(text, v);
      });
    }
  }
  return texts.map((t) => embeddingCache.get(t) ?? []);
}

/** Cosine similarity between the candidate profile and every founder, using MiniLM embeddings. */
export async function semanticSimilarities(
  profile: CandidateProfile,
  founders: FounderRecord[],
  onProgress?: (percent: number) => void,
): Promise<number[]> {
  const [query, ...docs] = await embedTexts(
    [profileText(profile), ...founders.map(founderText)],
    onProgress,
  );
  return docs.map((d) => cosine(query ?? [], d));
}
