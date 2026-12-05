import { Link, useRouterState } from "@tanstack/react-router";
import {
  Cpu,
  Database,
  Download,
  LineChart,
  MailPlus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  UserRound,
  UsersRound,
} from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { exportCsv, exportJson } from "@/services/exporter";
import { hasProfileSignal } from "@/services/matchingEngine";
import { useStore } from "@/state/store";
import { initials } from "./bits";

const NAV = [
  { to: "/", label: "Your Profile", icon: UserRound },
  { to: "/founders", label: "Matched Founders", icon: UsersRound },
  { to: "/studio", label: "Email Studio", icon: MailPlus },
  { to: "/tracker", label: "Outreach Tracker", icon: LineChart },
] as const;

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-7 shrink-0" aria-hidden>
      <rect width="32" height="32" rx="8" className="fill-brand" />
      <path
        d="M9 22 22 9m0 0h-8.5M22 9v8.5"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-brand-foreground"
      />
    </svg>
  );
}

function AppSidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { state, founders, matches, matchById, hydrated, resetDemo, clearAll } = useStore();
  const ready = hydrated && hasProfileSignal(state.profile);
  const strong = matches.filter((m) => m.score >= 70).length;
  const tracked = Object.keys(state.outreach).length;
  const badge = (to: string) =>
    to === "/founders" && ready ? strong : to === "/tracker" && tracked ? tracked : null;

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link to="/" className="flex items-center gap-2 px-1 py-1.5">
          <Logo />
          <span className="truncate font-display text-sm leading-none font-extrabold uppercase group-data-[collapsible=icon]:hidden">
            Reach<span className="text-brand">Foundry</span>
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workflow</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV.map((item, i) => (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === item.to}
                    tooltip={item.label}
                    className="data-[active=true]:text-brand"
                  >
                    <Link to={item.to}>
                      <item.icon />
                      <span>
                        <span className="mr-1.5 font-mono text-xs text-muted-foreground">
                          {i + 1}
                        </span>
                        {item.label}
                      </span>
                    </Link>
                  </SidebarMenuButton>
                  {badge(item.to) !== null && <SidebarMenuBadge>{badge(item.to)}</SidebarMenuBadge>}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton tooltip="Data & reset">
                  <Database />
                  <span>Data &amp; reset</span>
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-60">
                <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                  Saved in this browser only
                </DropdownMenuLabel>
                <DropdownMenuItem onSelect={() => exportJson(state)}>
                  <Download /> Export everything (JSON)
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() =>
                    exportCsv(
                      state,
                      founders,
                      new Map([...matchById].map(([id, m]) => [id, m.score])),
                    )
                  }
                >
                  <Download /> Export outreach (CSV)
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => {
                    resetDemo();
                    toast.success("Demo state loaded", {
                      description: "Sample profile and 3 tracked founders.",
                    });
                  }}
                >
                  <RotateCcw /> Reset to demo state
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => {
                    clearAll();
                    toast("All local data cleared");
                  }}
                >
                  <Trash2 /> Clear all data
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

function TopBar() {
  const { state, engine, hydrated } = useStore();
  const hasProfile = hydrated && hasProfileSignal(state.profile);
  const engineLabel =
    engine.status === "ready"
      ? "MiniLM-L6 in-browser"
      : engine.status === "loading"
        ? `Loading MiniLM${engine.progress ? ` ${engine.progress}%` : "…"}`
        : "TF-IDF matching";

  return (
    <header className="sticky top-0 z-20 flex h-13 items-center gap-2 border-b bg-background/80 px-3 backdrop-blur-md sm:px-4">
      <SidebarTrigger />
      <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-success/20 bg-success-soft px-2.5 py-1 text-xs font-medium text-success">
        <ShieldCheck className="size-3.5 shrink-0" />
        <span className="truncate">Sandbox Safe-Mode Active</span>
      </span>
      <span
        className="hidden items-center gap-1.5 rounded-full border bg-card px-2.5 py-1 text-xs text-muted-foreground md:inline-flex"
        title="Similarity engine. Falls back to TF-IDF + keyword overlap while the open-source model loads."
        data-testid="engine-status"
      >
        <Cpu className="size-3.5" />
        {engineLabel}
      </span>
      <div className="ml-auto min-w-0">
        <Link
          to="/"
          className="inline-flex max-w-full items-center gap-2 rounded-full border bg-card py-1 pr-3 pl-1 text-xs font-medium transition-colors hover:bg-accent"
        >
          <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
            {hasProfile ? initials(state.profile.name || "You") : "+"}
          </span>
          <span className="truncate">
            {hasProfile
              ? `${state.profile.name || "Your profile"} · ${state.profile.facts.skills.length} skills`
              : "Add your CV"}
          </span>
        </Link>
      </div>
    </header>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar />
          <div className="relative flex flex-1 flex-col">
            <div
              aria-hidden
              className="glow-hero pointer-events-none absolute inset-x-0 top-0 h-96"
            />
            <main className="relative mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
              {children}
            </main>
          </div>
        </div>
      </div>
    </SidebarProvider>
  );
}
