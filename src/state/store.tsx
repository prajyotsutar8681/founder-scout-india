import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { INDIAN_STARTUPS } from "@/data/indianStartups";
import { EMPTY_PROFILE, SAMPLE_PROFILE } from "@/data/sampleProfile";
import { generateEmail, simulatedReply } from "@/services/emailGenerator";
import {
  founderText,
  hasProfileSignal,
  profileText,
  rankFounders,
  semanticSimilarities,
} from "@/services/matchingEngine";
import type {
  AppState,
  CandidateProfile,
  EmailTone,
  FounderRecord,
  MatchResult,
  OutreachRecord,
  SentSnapshot,
} from "@/types";

const STORAGE_KEY = "reachfoundry:v1";
export const DEFAULT_TEST_EMAIL = "your.email@example.com";

const EMPTY_STATE: AppState = {
  profile: EMPTY_PROFILE,
  customStartups: [],
  outreach: {},
  testEmail: DEFAULT_TEST_EMAIL,
};

export type EngineStatus = "idle" | "loading" | "ready" | "unavailable";

interface StoreValue {
  state: AppState;
  hydrated: boolean;
  founders: FounderRecord[];
  matches: MatchResult[];
  matchById: Map<string, MatchResult>;
  engine: { status: EngineStatus; progress: number };
  setProfile: (patch: Partial<CandidateProfile>) => void;
  addStartup: (founder: FounderRecord) => void;
  removeStartup: (id: string) => void;
  ensureDraft: (founderId: string, tone?: EmailTone) => void;
  saveDraft: (founderId: string, patch: Pick<OutreachRecord, "tone" | "subject" | "body">) => void;
  updateOutreach: (
    founderId: string,
    patch: Partial<Pick<OutreachRecord, "status" | "notes">>,
  ) => void;
  logTestSend: (
    founderId: string,
    draft: Pick<OutreachRecord, "tone">,
    snapshot: Omit<SentSnapshot, "at">,
  ) => void;
  simulateReply: (founderId: string) => void;
  removeOutreach: (founderId: string) => void;
  setTestEmail: (email: string) => void;
  resetDemo: () => void;
  clearAll: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

function buildDemoState(): AppState {
  const now = Date.now();
  const ranked = rankFounders(SAMPLE_PROFILE, INDIAN_STARTUPS);
  const outreach: Record<string, OutreachRecord> = {};
  ranked.slice(0, 3).forEach((match, i) => {
    const tone: EmailTone = "builder";
    const email = generateEmail(SAMPLE_PROFILE, match, tone);
    const sentAt = now - (i + 1) * 36 * 3600_000;
    const record: OutreachRecord = {
      founderId: match.founder.id,
      status: i === 0 ? "Replied" : i === 1 ? "Test Sent" : "Drafted",
      tone,
      subject: email.subject,
      body: email.body,
      notes: i === 0 ? "Demo entry — send the Loom by Friday." : "",
      createdAt: sentAt - 3600_000,
      updatedAt: sentAt,
      sends:
        i < 2
          ? [{ at: sentAt, to: DEFAULT_TEST_EMAIL, subject: email.subject, body: email.body }]
          : [],
      replies:
        i === 0 ? [{ at: sentAt + 5 * 3600_000, text: simulatedReply(match.founder, 0) }] : [],
    };
    outreach[match.founder.id] = record;
  });
  return { profile: SAMPLE_PROFILE, customStartups: [], outreach, testEmail: DEFAULT_TEST_EMAIL };
}

function parseStored(raw: string | null): AppState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || typeof parsed !== "object" || !parsed.profile) return null;
    return {
      profile: {
        ...EMPTY_PROFILE,
        ...parsed.profile,
        facts: { ...EMPTY_PROFILE.facts, ...parsed.profile.facts },
      },
      customStartups: Array.isArray(parsed.customStartups) ? parsed.customStartups : [],
      outreach: parsed.outreach && typeof parsed.outreach === "object" ? parsed.outreach : {},
      testEmail: typeof parsed.testEmail === "string" ? parsed.testEmail : DEFAULT_TEST_EMAIL,
    };
  } catch {
    return null;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(EMPTY_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [engine, setEngine] = useState<{ status: EngineStatus; progress: number }>({
    status: "idle",
    progress: 0,
  });
  const [semantic, setSemantic] = useState<{ key: string; sims: number[] } | null>(null);

  useEffect(() => {
    const stored = parseStored(window.localStorage.getItem(STORAGE_KEY));
    if (stored) setState(stored);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full or blocked: the app keeps working in memory.
    }
  }, [state, hydrated]);

  const founders = useMemo(
    () => [...state.customStartups, ...INDIAN_STARTUPS],
    [state.customStartups],
  );

  const semanticKey = useMemo(
    () =>
      hasProfileSignal(state.profile)
        ? [profileText(state.profile), ...founders.map(founderText)].join("\u0001")
        : "",
    [state.profile, founders],
  );

  const latestKey = useRef("");
  useEffect(() => {
    latestKey.current = semanticKey;
    if (!hydrated || !semanticKey) return;
    const profile = state.profile;
    const timer = window.setTimeout(() => {
      setEngine((e) => (e.status === "ready" ? e : { status: "loading", progress: e.progress }));
      semanticSimilarities(profile, founders, (progress) =>
        setEngine((e) => (e.status === "loading" ? { status: "loading", progress } : e)),
      )
        .then((sims) => {
          setEngine({ status: "ready", progress: 100 });
          if (latestKey.current === semanticKey) setSemantic({ key: semanticKey, sims });
        })
        .catch((error: unknown) => {
          console.warn("MiniLM embeddings unavailable, using TF-IDF fallback.", error);
          setEngine({ status: "unavailable", progress: 0 });
        });
    }, 500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- semanticKey captures profile + founders
  }, [semanticKey, hydrated]);

  const matches = useMemo(
    () =>
      rankFounders(
        state.profile,
        founders,
        semantic && semantic.key === semanticKey ? semantic.sims : undefined,
      ),
    [state.profile, founders, semantic, semanticKey],
  );
  const matchById = useMemo(() => new Map(matches.map((m) => [m.founder.id, m])), [matches]);

  const matchRef = useRef(matchById);
  matchRef.current = matchById;

  const setProfile = useCallback((patch: Partial<CandidateProfile>) => {
    setState((s) => ({ ...s, profile: { ...s.profile, ...patch } }));
  }, []);

  const addStartup = useCallback((founder: FounderRecord) => {
    setState((s) => ({
      ...s,
      customStartups: [founder, ...s.customStartups.filter((f) => f.id !== founder.id)],
    }));
  }, []);

  const removeStartup = useCallback((id: string) => {
    setState((s) => {
      const outreach = { ...s.outreach };
      delete outreach[id];
      return { ...s, outreach, customStartups: s.customStartups.filter((f) => f.id !== id) };
    });
  }, []);

  const freshRecord = (s: AppState, founderId: string, tone: EmailTone): OutreachRecord | null => {
    const match = matchRef.current.get(founderId);
    if (!match) return null;
    const email = generateEmail(s.profile, match, tone);
    const now = Date.now();
    return {
      founderId,
      status: "Drafted",
      tone,
      subject: email.subject,
      body: email.body,
      notes: "",
      createdAt: now,
      updatedAt: now,
      sends: [],
      replies: [],
    };
  };

  const ensureDraft = useCallback((founderId: string, tone: EmailTone = "builder") => {
    setState((s) => {
      if (s.outreach[founderId]) return s;
      const record = freshRecord(s, founderId, tone);
      return record ? { ...s, outreach: { ...s.outreach, [founderId]: record } } : s;
    });
  }, []);

  const saveDraft = useCallback<StoreValue["saveDraft"]>((founderId, patch) => {
    setState((s) => {
      const base = s.outreach[founderId] ?? freshRecord(s, founderId, patch.tone);
      if (!base) return s;
      return {
        ...s,
        outreach: { ...s.outreach, [founderId]: { ...base, ...patch, updatedAt: Date.now() } },
      };
    });
  }, []);

  const updateOutreach = useCallback<StoreValue["updateOutreach"]>((founderId, patch) => {
    setState((s) => {
      const base = s.outreach[founderId];
      if (!base) return s;
      return {
        ...s,
        outreach: { ...s.outreach, [founderId]: { ...base, ...patch, updatedAt: Date.now() } },
      };
    });
  }, []);

  const logTestSend = useCallback<StoreValue["logTestSend"]>((founderId, draft, snapshot) => {
    setState((s) => {
      const base = s.outreach[founderId] ?? freshRecord(s, founderId, draft.tone);
      if (!base) return s;
      const now = Date.now();
      const advanced = base.status === "Drafted" ? "Test Sent" : base.status;
      return {
        ...s,
        outreach: {
          ...s.outreach,
          [founderId]: {
            ...base,
            tone: draft.tone,
            status: advanced,
            updatedAt: now,
            sends: [...base.sends, { ...snapshot, at: now }],
          },
        },
      };
    });
  }, []);

  const simulateReply = useCallback((founderId: string) => {
    setState((s) => {
      const base = s.outreach[founderId];
      const match = matchRef.current.get(founderId);
      if (!base || !match) return s;
      const now = Date.now();
      return {
        ...s,
        outreach: {
          ...s.outreach,
          [founderId]: {
            ...base,
            status: base.status === "Call Booked" ? base.status : "Replied",
            updatedAt: now,
            replies: [
              ...base.replies,
              {
                at: now,
                text: simulatedReply(match.founder, base.replies.length + founderId.length),
              },
            ],
          },
        },
      };
    });
  }, []);

  const removeOutreach = useCallback((founderId: string) => {
    setState((s) => {
      const outreach = { ...s.outreach };
      delete outreach[founderId];
      return { ...s, outreach };
    });
  }, []);

  const setTestEmail = useCallback(
    (testEmail: string) => setState((s) => ({ ...s, testEmail })),
    [],
  );
  const resetDemo = useCallback(() => setState(buildDemoState()), []);
  const clearAll = useCallback(() => setState(EMPTY_STATE), []);

  const value = useMemo<StoreValue>(
    () => ({
      state,
      hydrated,
      founders,
      matches,
      matchById,
      engine,
      setProfile,
      addStartup,
      removeStartup,
      ensureDraft,
      saveDraft,
      updateOutreach,
      logTestSend,
      simulateReply,
      removeOutreach,
      setTestEmail,
      resetDemo,
      clearAll,
    }),
    [
      state,
      hydrated,
      founders,
      matches,
      matchById,
      engine,
      setProfile,
      addStartup,
      removeStartup,
      ensureDraft,
      saveDraft,
      updateOutreach,
      logTestSend,
      simulateReply,
      removeOutreach,
      setTestEmail,
      resetDemo,
      clearAll,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used inside <StoreProvider>");
  return value;
}
