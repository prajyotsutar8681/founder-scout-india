import { Plus, X } from "lucide-react";
import { useState } from "react";

export function TagEditor({
  label,
  values,
  onChange,
  placeholder,
  long = false,
}: {
  label: string;
  values: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
  long?: boolean;
}) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const value = draft.trim().slice(0, 160);
    if (value && !values.some((v) => v.toLowerCase() === value.toLowerCase()))
      onChange([...values, value]);
    setDraft("");
  };

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          {label}
        </h3>
        <span className="text-xs text-muted-foreground tabular-nums">{values.length}</span>
      </div>
      <ul className={long ? "flex flex-col gap-1.5" : "flex flex-wrap gap-1.5"}>
        {values.map((value) => (
          <li
            key={value}
            className={`inline-flex min-w-0 items-start gap-1 border bg-secondary py-1 pr-1 pl-2.5 text-xs font-medium ${long ? "rounded-md" : "rounded-full"}`}
          >
            <span className="min-w-0 break-words">{value}</span>
            <button
              type="button"
              aria-label={`Remove ${value}`}
              onClick={() => onChange(values.filter((v) => v !== value))}
              className="shrink-0 rounded-full p-0.5 text-muted-foreground hover:bg-border hover:text-foreground"
            >
              <X className="size-3" />
            </button>
          </li>
        ))}
        <li className="inline-flex min-w-36 flex-1 items-center gap-1 rounded-full border border-dashed pr-1 pl-2.5">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            placeholder={placeholder}
            aria-label={`Add to ${label}`}
            className="h-6 min-w-0 flex-1 bg-transparent text-xs outline-hidden placeholder:text-muted-foreground"
          />
          <button
            type="button"
            onClick={add}
            aria-label={`Add ${label}`}
            className="rounded-full p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <Plus className="size-3.5" />
          </button>
        </li>
      </ul>
    </div>
  );
}
