import { Link } from "@tanstack/react-router";
import { BadgeCheck, MapPin, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MatchResult } from "@/types";
import { Avatar, Panel, Pill, ScoreRing } from "./bits";

export function FounderCard({
  match,
  onView,
  onDraft,
}: {
  match: MatchResult;
  onView: () => void;
  onDraft: () => void;
}) {
  const f = match.founder;
  return (
    <Panel className="flex flex-col p-5 transition-colors hover:border-brand/50">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
        <Avatar name={f.founderName} />
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold">{f.founderName}</h3>
          <p className="truncate text-xs text-muted-foreground">
            {f.role} @ <span className="font-medium text-foreground">{f.company}</span>
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Pill>{f.stage}</Pill>
            <Pill>
              <MapPin className="size-3" />
              {f.city}
            </Pill>
            <Pill>{f.domain}</Pill>
            {f.custom && <Pill tone="warning">Added by you</Pill>}
          </div>
        </div>
        <div className="flex flex-col items-center">
          <ScoreRing score={match.score} />
          <span className="mt-0.5 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
            Match
          </span>
        </div>
      </div>

      <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">{f.recentHook}.</p>

      <div className="mt-3 flex-1">
        <p className="mb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
          Why you match
        </p>
        {match.commonalities.length ? (
          <div className="flex flex-wrap gap-1.5">
            {match.commonalities.map((c) => (
              <Pill
                key={c.kind}
                tone={c.kind === "skill" || c.kind === "domain" ? "brand" : "success"}
              >
                <span className="truncate">
                  {c.label}: {c.value}
                </span>
              </Pill>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            No direct overlap found — ranked on text similarity only.
          </p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <span className="inline-flex items-center gap-1 text-xs whitespace-nowrap text-success">
          <BadgeCheck className="size-3.5 shrink-0" />
          {f.verificationStatus}
        </span>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" size="sm" onClick={onView}>
            View Profile
          </Button>
          <Button size="sm" asChild>
            <Link to="/studio" search={{ founder: f.id }} onClick={onDraft}>
              <PenLine /> Draft Cold Email
            </Link>
          </Button>
        </div>
      </div>
    </Panel>
  );
}
