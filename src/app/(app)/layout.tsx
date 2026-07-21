"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import { NAV_ITEMS, NAV_GROUPS } from "@/lib/nav";
import { cn } from "@/lib/utils";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Search,
  Bell,
  Sun,
  Moon,
  Menu,
  ChevronLeft,
  Plus,
  Zap,
  CircleDot,
  PanelLeft,
  Command as CommandIcon,
  Settings,
  LogOut,
  UserCircle,
  CreditCard,
  Sparkles,
  Send,
  Smartphone,
  Workflow,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { FlowWAIcon } from "@/components/flowwa-logo";
import type { View } from "@/lib/types";

const VALID_VIEWS = new Set(NAV_ITEMS.map((i) => i.id));

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { view, setView, sidebarCollapsed, toggleSidebar, commandOpen, setCommandOpen, user, setUser } = useApp();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [notifCount] = React.useState(4);

  // Fetch current user on mount
  React.useEffect(() => {
    if (!user) {
      fetch("/api/auth/me")
        .then((r) => r.ok ? r.json() : null)
        .then((data) => {
          if (data?.user) setUser(data.user);
        })
        .catch(() => {});
    }
  }, []);

  // URL → Store sync: when URL changes, update store view
  React.useEffect(() => {
    const slug = pathname.split("/").filter(Boolean)[0];
    if (slug && VALID_VIEWS.has(slug) && slug !== view) {
      setView(slug as View);
    }
  }, [pathname]);

  // Store → URL sync: when store view changes, update URL
  // Use a ref to prevent initial mount from pushing a redundant URL
  const initialViewRef = React.useRef(true);
  React.useEffect(() => {
    if (initialViewRef.current) {
      initialViewRef.current = false;
      return;
    }
    const currentSlug = pathname.split("/").filter(Boolean)[0] || "dashboard";
    if (view !== currentSlug) {
      router.replace(`/${view}`);
    }
  }, [view]);

  // Keyboard shortcuts
  React.useEffect(() => {
    let gPressed = false;
    let gTimer: ReturnType<typeof setTimeout> | null = null;
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCommandOpen(true);
        return;
      }
      if (e.key === "g" && !e.metaKey && !e.ctrlKey && !e.altKey && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        gPressed = true;
        if (gTimer) clearTimeout(gTimer);
        gTimer = setTimeout(() => { gPressed = false; }, 800);
        return;
      }
      if (gPressed) {
        const map: Record<string, View> = {
          d: "dashboard", i: "inbox", m: "messaging", c: "campaigns",
          f: "flow-studio", t: "tickets", s: "sessions", n: "contacts", a: "analytics",
        };
        const v = map[e.key.toLowerCase()];
        if (v) { setView(v); gPressed = false; }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [setCommandOpen, setView]);

  // Sync sidebarCollapsed to localStorage
  React.useEffect(() => {
    const saved = localStorage.getItem("sidebar-collapsed");
    if (saved === "true" && !sidebarCollapsed) toggleSidebar();
  }, []);

  React.useEffect(() => {
    localStorage.setItem("sidebar-collapsed", String(sidebarCollapsed));
  }, [sidebarCollapsed]);

  // Auto-restore WhatsApp sessions on mount + poll for status
  const { sessions, setSessions } = useApp();
  React.useEffect(() => {
    fetchSessionsOnce();
    const interval = setInterval(fetchSessionsOnce, 10000);
    return () => clearInterval(interval);
  }, []);

  async function fetchSessionsOnce() {
    try {
      const r = await fetch("/api/sessions");
      if (r.ok) setSessions(await r.json());
    } catch {}
  }

  return (
    <div className="h-screen flex overflow-hidden bg-background">
      <div className="absolute top-0 left-0 right-0 z-50 h-0.5 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500" />

      {/* Desktop sidebar — fixed on left */}
      <aside
        className={cn(
          "hidden lg:flex flex-col border-r border-sidebar-border bg-sidebar shrink-0 transition-all duration-300 ease-out h-full",
          sidebarCollapsed ? "w-[68px]" : "w-[248px]"
        )}
      >
        <SidebarContent collapsed={sidebarCollapsed} />
      </aside>

      {/* Mobile sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-[260px] p-0 border-sidebar-border bg-sidebar">
          <SidebarContent collapsed={false} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Main — takes remaining width, scrolls internally */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Topbar onMobileMenu={() => setMobileOpen(true)} notifCount={notifCount} />
        <main className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="min-h-full"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
        <Footer />
      </div>

      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
    </div>
  );
}

function SidebarContent({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const { view, setView, toggleSidebar, user } = useApp();
  const router = useRouter();
  const groups = ["overview", "communication", "automation", "system"] as const;

  const navigate = (id: View) => {
    setView(id);
    router.push(`/${id}`);
    onNavigate?.();
  };

  const initials = user?.name
    ? user.name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2)
    : "?";

  const displayName = user?.name || "User";
  const displayEmail = user?.email || "";

  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <button
        onClick={() => router.push("/")}
        className={cn("flex items-center gap-2.5 h-16 px-4 border-b border-sidebar-border hover:bg-sidebar-accent/50 transition-colors w-full", collapsed && "justify-center px-0")}
      >
        <FlowWAIcon className="w-8 h-8 shrink-0" />
        {!collapsed && (
          <div className="flex flex-col leading-none text-left">
            <span className="font-semibold text-[15px] text-sidebar-foreground tracking-tight">FlowWA</span>
            <span className="text-[10px] text-muted-foreground mt-0.5">Build. Automate. Broadcast.</span>
          </div>
        )}
      </button>

      {/* Workspace switcher */}
      {!collapsed && (
        <div className="px-3 pt-3">
          <button
            onClick={() => { toast.info("Workspace switcher — FlowWA HQ"); }}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-sidebar-accent transition-colors text-left group"
          >
            <div className="w-7 h-7 rounded-md bg-gradient-to-br from-emerald-500 to-teal-600 grid place-items-center text-white text-xs font-bold shrink-0">F</div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-sidebar-foreground truncate">FlowWA HQ</div>
              <div className="text-[10px] text-muted-foreground">Pro plan · 3 members</div>
            </div>
            <ChevronLeft className="w-3.5 h-3.5 text-muted-foreground -rotate-90 group-hover:rotate-0 transition-transform" />
          </button>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto scroll-sidebar px-2 py-3 space-y-4 max-h-[calc(100vh-18rem)]">
        {groups.map((g) => {
          const items = NAV_ITEMS.filter((i) => i.group === g);
          if (!items.length) return null;
          return (
            <div key={g} className="space-y-0.5">
              {!collapsed && (
                <div className="px-2.5 mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">{NAV_GROUPS[g]}</div>
              )}
              {items.map((item) => {
                const active = view === item.id;
                const Icon = item.icon;
                return (
                  <Tooltip key={item.id} delayDuration={collapsed ? 200 : 1000}>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => navigate(item.id)}
                        className={cn(
                          "w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm transition-all relative group",
                          collapsed && "justify-center",
                          active
                            ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                            : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/60"
                        )}
                      >
                        {active && !collapsed && (
                          <motion.div layoutId="nav-indicator" className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-primary" />
                        )}
                        <Icon className={cn("w-[18px] h-[18px] shrink-0", active && "text-primary")} />
                        {!collapsed && <span className="flex-1 text-left truncate">{item.label}</span>}
                        {!collapsed && item.badge && (
                          <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-semibold bg-primary/15 text-primary">{item.badge}</Badge>
                        )}
                        {collapsed && item.badge && (
                          <span className="absolute top-1 right-1.5 w-1.5 h-1.5 rounded-full bg-primary" />
                        )}
                      </button>
                    </TooltipTrigger>
                    {collapsed && (
                      <TooltipContent side="right" className="font-medium">{item.label}</TooltipContent>
                    )}
                  </Tooltip>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Bottom: usage card + user */}
      <div className="border-t border-sidebar-border p-2.5 space-y-2">
        {!collapsed && <UsageCard />}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleSidebar}
            className="hidden lg:grid place-items-center w-8 h-8 rounded-lg hover:bg-sidebar-accent text-muted-foreground shrink-0"
            aria-label="Collapse sidebar"
          >
            <PanelLeft className={cn("w-4 h-4 transition-transform", collapsed && "rotate-180")} />
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className={cn("flex items-center gap-2 p-1.5 rounded-lg hover:bg-sidebar-accent transition-colors flex-1 min-w-0", collapsed && "justify-center")}>
                <Avatar className="w-7 h-7 shrink-0">
                  <AvatarFallback className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white text-xs font-semibold">{initials}</AvatarFallback>
                </Avatar>
                {!collapsed && (
                  <div className="flex-1 min-w-0 text-left">
                    <div className="text-xs font-medium truncate">{displayName}</div>
                    <div className="text-[10px] text-muted-foreground truncate">{displayEmail}</div>
                  </div>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" side="top" className="w-56">
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col">
                  <span className="text-sm font-medium">{displayName}</span>
                  <span className="text-xs text-muted-foreground">{displayEmail}</span>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate("settings")}><UserCircle className="w-4 h-4 mr-2" /> Profile</DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("settings")}><CreditCard className="w-4 h-4 mr-2" /> Billing</DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("settings")}><Settings className="w-4 h-4 mr-2" /> Settings</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                useApp.getState().setUser(null);
                router.push("/");
              }}><LogOut className="w-4 h-4 mr-2" /> Sign out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}

function WaStatusBadge() {
  const sessions = useApp((s) => s.sessions);
  const router = useRouter();
  const connected = sessions.filter((s) => s.status === "connected");
  const pending = sessions.filter((s) => s.status === "qr" || s.status === "connecting" || s.status === "reconnecting");
  const noneActive = sessions.length === 0;
  const allDisconnected = sessions.length > 0 && connected.length === 0 && pending.length === 0;

  let label: string;
  let dotClass: string;
  if (noneActive) {
    label = "No session";
    dotClass = "bg-muted-foreground";
  } else if (pending.length > 0) {
    label = "Connecting…";
    dotClass = "bg-amber-500 animate-pulse";
  } else if (connected.length > 0) {
    label = `${connected.length} connected`;
    dotClass = "bg-emerald-500";
  } else {
    label = "Disconnected";
    dotClass = "bg-rose-500";
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          onClick={() => router.push("/sessions")}
          className="flex items-center gap-1.5 h-7 px-2 rounded-md hover:bg-muted transition-colors text-xs text-muted-foreground"
        >
          <span className="relative flex h-2 w-2">
            {pending.length > 0 && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-500 opacity-75" />
            )}
            <span className={`relative inline-flex rounded-full h-2 w-2 ${dotClass}`} />
          </span>
          <span>{label}</span>
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">
        <p className="text-xs">WhatsApp sessions — click to manage</p>
        {connected.length > 0 && <p className="text-xs text-emerald-500">{connected.map((s) => s.pushName || s.label).join(", ")} connected</p>}
        {pending.length > 0 && <p className="text-xs text-amber-500">{pending.length} session(s) connecting…</p>}
      </TooltipContent>
    </Tooltip>
  );
}

function Topbar({ onMobileMenu, notifCount }: { onMobileMenu: () => void; notifCount: number }) {
  const { setCommandOpen } = useApp();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  return (
    <header className="h-16 shrink-0 border-b border-border bg-background/80 backdrop-blur-xl flex items-center gap-2 px-3 sm:px-5">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMobileMenu}>
        <Menu className="w-5 h-5" />
      </Button>

      {/* Search trigger */}
      <button
        onClick={() => setCommandOpen(true)}
        className="group flex items-center gap-2 h-9 px-3 rounded-lg bg-muted/60 hover:bg-muted border border-transparent hover:border-border transition-all text-sm text-muted-foreground w-full max-w-md"
      >
        <Search className="w-4 h-4" />
        <span className="flex-1 text-left">Search or jump to…</span>
        <kbd className="hidden sm:flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-border bg-background text-[10px] font-mono">
          <CommandIcon className="w-2.5 h-2.5" />K
        </kbd>
      </button>

      <div className="flex-1" />

      <div className="flex items-center gap-1">
        <WaStatusBadge />
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="sm" className="hidden md:flex gap-1.5 text-muted-foreground" onClick={() => router.push("/messaging")}>
              <Plus className="w-4 h-4" /> New Campaign
            </Button>
          </TooltipTrigger>
          <TooltipContent>New broadcast campaign</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" onClick={() => router.push("/flow-studio")}>
              <Zap className="w-[18px] h-[18px]" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Flow Studio</TooltipContent>
        </Tooltip>

        {/* Notifications */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="w-[18px] h-[18px]" />
              {notifCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-destructive ring-2 ring-background" />
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 p-0">
            <div className="flex items-center justify-between px-3 py-2.5 border-b">
              <span className="text-sm font-semibold">Notifications</span>
              <Button variant="ghost" size="sm" className="h-6 text-xs">Mark all read</Button>
            </div>
            <div className="max-h-96 overflow-y-auto scroll-thin">
              {[
                { t: "Campaign completed", b: "Diwali Mega Sale Blast — 99.6% delivery", c: "bg-emerald-500", time: "2m" },
                { t: "New urgent ticket", b: "TKT-000112 — Order not delivered", c: "bg-rose-500", time: "8m" },
                { t: "Session healthy", b: "Sales Line connected and stable", c: "bg-sky-500", time: "1h" },
                { t: "18 messages failed", b: "Auto-retry scheduled in 2 min", c: "bg-amber-500", time: "3h" },
              ].map((n, i) => (
                <div key={i} className="flex gap-3 px-3 py-2.5 hover:bg-accent cursor-pointer border-b last:border-0">
                  <div className={cn("w-2 h-2 rounded-full mt-1.5 shrink-0", n.c)} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium">{n.t}</div>
                    <div className="text-xs text-muted-foreground truncate">{n.b}</div>
                  </div>
                  <span className="text-[10px] text-muted-foreground shrink-0">{n.time}</span>
                </div>
              ))}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Theme toggle */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
              {mounted && theme === "dark" ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>Toggle theme</TooltipContent>
        </Tooltip>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="shrink-0 border-t border-border bg-background/60 backdrop-blur h-10 flex items-center justify-between px-4 text-[11px] text-muted-foreground">
      <div className="flex items-center gap-3">
        <span className="flex items-center gap-1.5">
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
          </span>
          All systems operational
        </span>
        <span className="hidden sm:inline">·</span>
        <span className="hidden sm:inline">whatsapp-web.js v1.23</span>
      </div>
      <div className="flex items-center gap-3">
        <span className="hidden md:inline">v2.4.1</span>
        <span>© FlowWA 2025</span>
      </div>
    </footer>
  );
}

function UsageCard() {
  const [data, setData] = React.useState<{ plan: { label: string }; usage: { messages: { used: number; limit: number; remaining: number; percentage: number }; sessions: { used: number; limit: number } } } | null>(null);
  React.useEffect(() => {
    fetch("/api/usage").then((r) => r.json()).then(setData).catch(() => {});
  }, []);
  if (!data) {
    return (
      <div className="rounded-xl bg-gradient-to-br from-primary/10 to-chart-3/10 border border-primary/20 p-3">
        <div className="flex items-center gap-1.5 mb-1.5">
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          <span className="text-xs font-semibold">Pro Plan</span>
        </div>
        <div className="text-[11px] text-muted-foreground mb-2">Loading usage…</div>
        <div className="h-1.5 rounded-full bg-background/60 overflow-hidden">
          <div className="h-full rounded-full bg-primary" style={{ width: "0%" }} />
        </div>
      </div>
    );
  }
  const { plan, usage } = data;
  const { messages, sessions } = usage;
  return (
    <div className="rounded-xl bg-gradient-to-br from-primary/10 to-chart-3/10 border border-primary/20 p-3">
      <div className="flex items-center gap-1.5 mb-1.5">
        <Sparkles className="w-3.5 h-3.5 text-primary" />
        <span className="text-xs font-semibold">{plan.label} Plan</span>
      </div>
      <div className="text-[11px] text-muted-foreground mb-2">{messages.used.toLocaleString()} / {messages.limit.toLocaleString()} messages used this month</div>
      <div className="h-1.5 rounded-full bg-background/60 overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500",
            messages.percentage > 90 ? "bg-red-500" : messages.percentage > 70 ? "bg-amber-500" : "bg-primary"
          )}
          style={{ width: `${messages.percentage}%` }}
        />
      </div>
      <div className="flex justify-between mt-1.5 text-[10px] text-muted-foreground">
        <span>{sessions.used} / {sessions.limit} sessions</span>
        <span>{messages.remaining.toLocaleString()} remaining</span>
      </div>
    </div>
  );
}

function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { setView } = useApp();
  const router = useRouter();
  const go = (v: View) => { setView(v); router.push(`/${v}`); onOpenChange(false); };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Search anything, jump to a module, run a command…" />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Navigation">
          {NAV_ITEMS.map((item) => (
            <CommandItem key={item.id} onSelect={() => go(item.id)} value={`${item.label} navigate ${item.id}`}>
              <item.icon className="w-4 h-4 mr-2" />
              <span>{item.label}</span>
              {item.shortcut && <span className="ml-auto text-[10px] text-muted-foreground font-mono">{item.shortcut}</span>}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Actions">
          <CommandItem onSelect={() => go("messaging")}><Send className="w-4 h-4 mr-2" /> New broadcast campaign</CommandItem>
          <CommandItem onSelect={() => go("flow-studio")}><Workflow className="w-4 h-4 mr-2" /> Create a new flow</CommandItem>
          <CommandItem onSelect={() => go("contacts")}><Plus className="w-4 h-4 mr-2" /> Import contacts from CSV</CommandItem>
          <CommandItem onSelect={() => go("sessions")}><Smartphone className="w-4 h-4 mr-2" /> Connect a WhatsApp number</CommandItem>
          <CommandItem onSelect={() => { toast.success("Exported 25 contacts to CSV"); onOpenChange(false); }}><CircleDot className="w-4 h-4 mr-2" /> Export contacts to CSV</CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Help">
          <CommandItem onSelect={() => { toast.info("Opening docs…"); onOpenChange(false); }}><Sparkles className="w-4 h-4 mr-2" /> Open documentation</CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
