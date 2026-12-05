# ReachFoundry

**Client-side AI cold-emailing and Indian startup founder matching engine.**

ReachFoundry helps builders and early-career engineers discover high-overlap Indian startup founders, inspect why they match, and draft grounded, sub-90-word cold emails — running **100% in the browser** with **zero paid API keys** and **strictly sandboxed sending**.

---

## Core Problem Solved

Cold outreach to startup founders usually fails for two reasons:

1. **Generic spray-and-pray**: Candidates send templated pitches without identifying real overlap in stack, domain, or builder background.
2. **Expensive & risky tooling**: Commercial enrichment and AI outreach tools charge per-seat/per-lead fees, require external LLM API keys, and risk firing unvetted emails to real inboxes.

ReachFoundry solves this with a frugal, transparent, local-first pipeline:

- **Structured CV / Résumé Fact Extraction** (`.txt`, `.pdf` via `pdfjs-dist`, or raw text) into editable pills (`Education`, `Past Experience`, `Technical Skills`, `Domains`, `Proof-of-Work Projects`).
- **Transparent Founder Ranking** across 40+ Indian startups (Sarvam AI, Composio, Postman, Razorpay, Hasura, Appsmith, SigNoz, Zerodha, etc.) plus user-added startups, with explicit **"Why You Match"** commonality badges.
- **Email Pattern & Verification Inspector** showing predicted `first@domain` permutations, MX provider routing, and an interactive **Cost-per-1,000 Founders Estimator**.
- **Grounded Cold Email Studio** with 3 angles (`Builder Proof`, `Shared Tech & Domain`, `Ultra-Short Note`) assembled strictly from extracted profile facts and founder records.
- **Outreach Pipeline Tracker** (`Drafted` → `Test Sent` → `Follow-up Due` → `Replied` → `Call Booked`) with editable notes, simulated replies, and JSON/CSV export.

---

## Architecture & Frugality

ReachFoundry is engineered to run with **zero backend** and **zero API keys**:

- **State & Persistence**: All application state lives in `src/state/store.tsx` (React Context persisted to `localStorage` under `reachfoundry:v1`, hydrated client-side).
- **In-Browser Semantic Matching (`src/services/matchingEngine.ts`)**:
  - Dynamically loads `Xenova/all-MiniLM-L6-v2` (`q8` quantized) via `@huggingface/transformers` in the browser to compute cosine similarity between candidate and founder embeddings.
  - Provides an instant, deterministic **TF-IDF cosine similarity** fallback when the model is loading or unavailable offline.
  - Blends semantic similarity (`50%`) with structured entity overlap (`50%`: shared skills, domain overlap, alma mater, past employers, builder ethos, stage preference).
- **Deterministic Grounded NLG (`src/services/emailGenerator.ts`)**:
  - Templates are composed strictly from verified profile facts and founder metadata — eliminating LLM hallucinations, token costs, and latency.
  - `Builder Proof` mode enforces `< 85` words; `Ultra-Short Note` enforces a 3-line body.
- **Browser-Only Heavy Libraries**: `@huggingface/transformers` and `pdfjs-dist` are dynamically imported inside effects/handlers so SSR routes remain fast and lightweight.

---

## Safety Guarantees (Sandbox Safe-Mode)

ReachFoundry **never** contacts real founders:

- Every outgoing test email is routed through `buildTestSend()` in `src/services/emailGenerator.ts`.
- `buildTestSend()` validates the user's own test recipient address with Zod and **throws an error** if the recipient matches `founder.emailPattern`.
- Subjects are prefixed with `[TEST · Founder, Company]` and bodies include a sandbox disclaimer.
- Clicking **Send Test Email** logs a simulated delivery into the Outreach Tracker; clicking **Open in Default Mail Client (`mailto:`)** opens the user's local mail client addressed strictly to their own test inbox.

---

## Tech Stack & Project Structure

- **Framework**: React 19, TypeScript, TanStack Start + TanStack Router (`validateSearch` with Zod 4), Vite 8, Nitro
- **UI**: Tailwind CSS v4, shadcn/ui (Radix Primitives), Lucide Icons, Sonner
- **In-Browser AI & Parsing**: `@huggingface/transformers` (`all-MiniLM-L6-v2`), `pdfjs-dist`
- **Testing & Quality**: Vitest, Testing Library, ESLint, Prettier

```text
src/
├── components/
│   ├── app/                  # AppShell, FounderCard, FounderDrawer, TagEditor, AddStartupDialog
│   └── ui/                   # Reusable Radix/Tailwind UI primitives
├── data/
│   ├── indianStartups.ts     # 40+ seeded Indian startup founders + predictEmail()
│   └── sampleProfile.ts      # 1-click sample candidate profile
├── routes/
│   ├── __root.tsx            # Root shell, metadata, StoreProvider
│   ├── index.tsx             # 1. Your Profile (CV/PDF upload & fact extractor)
│   ├── founders.tsx          # 2. Matched Founders (search, filters, drawer)
│   ├── studio.tsx            # 3. Email Studio (3 tones, grounding, sandbox send)
│   └── tracker.tsx           # 4. Outreach Tracker (pipeline, notes, simulated replies)
├── services/
│   ├── factExtractor.ts      # Deterministic résumé fact & name extraction
│   ├── matchingEngine.ts     # MiniLM embeddings + TF-IDF fallback + commonality scoring
│   ├── emailGenerator.ts     # Grounded email templates & buildTestSend() sandbox guard
│   ├── resumeParser.ts       # Client-side .txt / .pdf reader
│   └── exporter.ts           # JSON & CSV export helpers
├── state/
│   └── store.tsx             # LocalStorage-backed React Context store
└── test/                     # Vitest unit & routing tests
```

---

## Local Setup & Build Instructions

### Prerequisites

- Node.js `>= 20` (tested on Node `24.x`)
- `npm` `>= 10`

### Install & Run

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev
```

### Verify, Test & Build

```bash
# Run unit & routing tests
npm test

# Run TypeScript typecheck
npx tsc --noEmit

# Run ESLint
npm run lint

# Build for production
npm run build
```
