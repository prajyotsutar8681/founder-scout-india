import type { AppState, FounderRecord } from "@/types";

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function exportJson(state: AppState) {
  downloadBlob(
    new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
    "reachfoundry-data.json",
  );
}

function cell(value: string | number): string {
  const s = String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function outreachCsv(
  state: AppState,
  founders: FounderRecord[],
  scores: Map<string, number>,
): string {
  const byId = new Map(founders.map((f) => [f.id, f]));
  const header = [
    "Founder",
    "Role",
    "Company",
    "Match %",
    "Status",
    "Subject",
    "Test sent to",
    "Last sent",
    "Replies",
    "Notes",
  ];
  const rows = Object.values(state.outreach).map((r) => {
    const f = byId.get(r.founderId);
    const last = r.sends[r.sends.length - 1];
    return [
      f?.founderName ?? r.founderId,
      f?.role ?? "",
      f?.company ?? "",
      scores.get(r.founderId) ?? "",
      r.status,
      r.subject,
      last?.to ?? "",
      last ? new Date(last.at).toISOString() : "",
      r.replies.length,
      r.notes,
    ];
  });
  return [header, ...rows].map((row) => row.map(cell).join(",")).join("\n");
}

export function exportCsv(state: AppState, founders: FounderRecord[], scores: Map<string, number>) {
  downloadBlob(
    new Blob([outreachCsv(state, founders, scores)], { type: "text/csv;charset=utf-8" }),
    "reachfoundry-outreach.csv",
  );
}
