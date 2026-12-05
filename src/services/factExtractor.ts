import type { ExtractedFacts } from "@/types";

/** Canonical skill → patterns that identify it in free text. */
const SKILLS: [string, RegExp][] = [
  ["React", /\breact(?:\.?js)?\b(?!\s+native)/i],
  ["React Native", /\breact\s+native\b/i],
  ["TypeScript", /\btypescript\b/i],
  ["JavaScript", /\bjavascript\b/i],
  ["Next.js", /\bnext\.?js\b/i],
  ["Node.js", /\bnode(?:\.?js)?\b/i],
  ["Vue", /\bvue(?:\.?js)?\b/i],
  ["Python", /\bpython\b/i],
  ["FastAPI", /\bfastapi\b/i],
  ["Django", /\bdjango\b/i],
  ["Flask", /\bflask\b/i],
  ["Java", /\bjava\b(?!script)/i],
  ["Go", /\bgolang\b|\bGo\b(?=[,\s]*(?:,|\n|$|and\b|Rust|Python))/],
  ["Rust", /\brust\b/i],
  ["C++", /\bc\+\+/i],
  ["Kotlin", /\bkotlin\b/i],
  ["Swift", /\bswift\b/i],
  ["PostgreSQL", /\bpostgres(?:ql)?\b/i],
  ["MongoDB", /\bmongo(?:db)?\b/i],
  ["MySQL", /\bmysql\b/i],
  ["SQL", /\bsql\b/i],
  ["Redis", /\bredis\b/i],
  ["GraphQL", /\bgraphql\b/i],
  ["Docker", /\bdocker\b/i],
  ["Kubernetes", /\bkubernetes\b|\bk8s\b/i],
  ["AWS", /\baws\b|amazon web services/i],
  ["GCP", /\bgcp\b|google cloud/i],
  ["PyTorch", /\bpytorch\b/i],
  ["TensorFlow", /\btensorflow\b/i],
  ["LangChain", /\blangchain\b/i],
  ["LLM", /\bllms?\b|large language model/i],
  ["RAG", /\brag\b|retrieval[- ]augmented/i],
  ["AI Agents", /\b(?:ai\s+)?agents?\b|\bagentic\b/i],
  ["Machine Learning", /\bmachine learning\b|\bml\b/i],
  ["Deep Learning", /\bdeep learning\b/i],
  ["Computer Vision", /\bcomputer vision\b|\bopencv\b/i],
  ["NLP", /\bnlp\b|natural language processing/i],
  ["Data Engineering", /\bdata engineering\b|\betl\b|\bairflow\b/i],
  ["APIs", /\b(?:rest(?:ful)?\s+)?apis?\b/i],
  ["Tailwind CSS", /\btailwind\b/i],
  ["Figma", /\bfigma\b/i],
  ["Git", /\bgit\b(?!hub)/i],
  ["Open Source", /\bopen[- ]source\b/i],
  ["Product", /\bproduct management\b|\bproduct manager\b/i],
  ["Growth", /\bgrowth\b|\bseo\b/i],
];

const DOMAINS: [string, RegExp][] = [
  ["AI / LLMs", /\bllms?\b|\bgenerative ai\b|\bgenai\b|\brag\b|\bagents?\b|\bnlp\b|\bai\b/i],
  ["Developer Tools", /\bdeveloper tools?\b|\bdev ?tools?\b|\bcli\b|\bsdk\b|\bapi platform\b/i],
  ["Healthcare AI", /\bmedical\b|\bhealth(?:care)?\b|\bradiology\b|\bx-ray\b/i],
  ["Computer Vision", /\bcomputer vision\b|\bimaging\b|\bimage (?:classification|segmentation)\b/i],
  ["FinTech", /\bfintech\b|\bpayments?\b|\bupi\b|\bbanking\b|\binvesting\b|\btrading\b/i],
  ["SaaS", /\bsaas\b|\bb2b\b|\bdashboard\b/i],
  ["EdTech & Hiring", /\binterview\b|\bedtech\b|\bstudents?\b|\bhiring\b/i],
  ["Open Source", /\bopen[- ]source\b/i],
  ["Consumer Apps", /\bconsumer\b|\bmobile app\b|\bmarketplace\b|\bsocial\b/i],
  ["Data Infrastructure", /\bdata pipeline\b|\betl\b|\bdata engineering\b|\banalytics\b/i],
  ["Hackathons", /\bhackathons?\b/i],
];

const EDU_RE =
  /\b(B\.?\s?Tech|B\.?E\.?|M\.?\s?Tech|B\.?Sc|M\.?Sc|BCA|MCA|MBA|Bachelor|Master|Ph\.?D|IIT|NIT|IIIT|BITS|University|College|Institute of)\b/;
const ROLE_RE =
  /\b(intern(?:ship)?|engineer|developer|sde|analyst|associate|consultant|manager|lead|designer|researcher)\b/i;
const COMPANY_RE = /(?:\bat\b|@)\s+([A-Z][A-Za-z0-9&.'-]*(?:\s+[A-Z][A-Za-z0-9&.'-]*){0,3})/g;
const PROJECT_RE =
  /\b(built|developed|created|shipped|launched|designed|engineered|founded|led)\b/i;

function lines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/^[\s•·*\-–—>]+/, "").trim())
    .filter(Boolean);
}

function unique(values: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of values) {
    const key = v.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(v);
    }
  }
  return out;
}

function clip(value: string, max: number): string {
  return value.length <= max ? value : `${value.slice(0, max - 1).trimEnd()}…`;
}

export function extractName(text: string): string {
  const first = lines(text)[0] ?? "";
  const words = first.split(/\s+/);
  const looksLikeName =
    words.length >= 1 &&
    words.length <= 4 &&
    !/[\d@:|/]/.test(first) &&
    words.every((w) => /^[A-Z][A-Za-z.'-]*$/.test(w));
  return looksLikeName ? first : "";
}

/** Deterministic, dictionary + pattern based fact extraction. Runs entirely in the browser. */
export function extractFacts(text: string): ExtractedFacts {
  const all = lines(text);

  const skills = SKILLS.filter(([, re]) => re.test(text)).map(([name]) => name);
  const domains = DOMAINS.filter(([, re]) => re.test(text)).map(([name]) => name);

  const education = unique(
    all
      .filter((l) => EDU_RE.test(l) && l.length > 8 && !PROJECT_RE.test(l))
      .map((l) => clip(l.replace(/\s*\((?:19|20)\d{2}.*$/, "").replace(/,\s*CGPA.*$/i, ""), 90)),
  ).slice(0, 3);

  const companies: string[] = [];
  for (const l of all) {
    if (!ROLE_RE.test(l)) continue;
    for (const m of l.matchAll(COMPANY_RE)) {
      const name = m[1]?.trim();
      if (name && name.length > 1) companies.push(name);
    }
  }

  const projects = unique(
    all
      .filter((l) => PROJECT_RE.test(l) && l.length >= 25 && l.length <= 220)
      .map((l) => clip(l, 140)),
  ).slice(0, 5);

  return {
    education,
    companies: unique(companies).slice(0, 5),
    skills: skills.slice(0, 24),
    domains: domains.slice(0, 8),
    projects,
  };
}
