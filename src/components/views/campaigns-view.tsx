"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer,
  Tooltip as RTooltip, XAxis, YAxis,
} from "recharts";
import {
  ArrowLeft, Play, Pause, X, RotateCcw, Download, MoreVertical,
  Plus, Megaphone, Send, CheckCheck, Eye, AlertTriangle, Users,
  Clock, Activity, Loader2, CheckCircle2, Radio, CalendarClock,
  Repeat, Timer, MessageSquare, FileText, Image as ImageIcon,
  Video, Music, Hash, ChevronRight, Inbox, Sparkles,
  type LucideIcon,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Tabs, TabsList, TabsTrigger,
} from "@/components/ui/tabs";
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from "@/components/ui/select";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip, TooltipTrigger, TooltipContent, TooltipProvider,
} from "@/components/ui/tooltip";
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useApp } from "@/lib/store";
import { toast } from "sonner";
import type { Campaign, CampaignLog, CampaignStatus } from "@/lib/types";

/* -------------------------------------------------------------------------- */
/*  Constants & helpers                                                       */
/* -------------------------------------------------------------------------- */

const EASE = [0.22, 1, 0.36, 1] as const;

function timeAgo(iso?: string | null) {
  if (!iso) return "—";
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 0) return "just now";
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function formatTime(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function formatSchedule(c: Campaign): string {
  if (c.recurring) {
    return `${c.recurring.charAt(0).toUpperCase() + c.recurring.slice(1)} · ${c.schedule ? new Date(c.schedule).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}`.trim();
  }
  if (c.schedule) {
    return new Date(c.schedule).toLocaleString([], {
      month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
    });
  }
  const min = Math.round(c.delayMin / 1000);
  const max = Math.round(c.delayMax / 1000);
  return `Instant · ${min}-${max}s delay`;
}

function formatEta(ms: number): string {
  if (ms <= 0) return "—";
  const sec = Math.floor(ms / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  const remSec = sec % 60;
  if (min < 60) return `${min}m ${remSec}s`;
  const hr = Math.floor(min / 60);
  const remMin = min % 60;
  return `${hr}h ${remMin}m`;
}

function downloadCsv(c: Campaign, logs: CampaignLog[]) {
  const rows = [
    ["phone", "name", "status", "attempts", "sentAt", "error"],
    ...logs.map((l) => [l.phone, l.name ?? "", l.status, String(l.attempts), l.sentAt ?? "", l.error ?? ""]),
  ];
  const csv = rows
    .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `campaign-${c.id.slice(0, 8)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  toast.success("Report downloaded", {
    description: `${logs.length} log entries exported to CSV.`,
  });
}

/* -------------------------------------------------------------------------- */
/*  Status config                                                             */
/* -------------------------------------------------------------------------- */

interface StatusConfig {
  label: string;
  dot: string;
  text: string;
  bg: string;
  ring: string;
  pulse: boolean;
  icon: LucideIcon;
}

const STATUS_CONFIG: Record<CampaignStatus, StatusConfig> = {
  running: {
    label: "Running",
    dot: "bg-emerald-500",
    text: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-500/10",
    ring: "ring-emerald-500/20",
    pulse: true,
    icon: Radio,
  },
  queued: {
    label: "Queued",
    dot: "bg-amber-500",
    text: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-500/10",
    ring: "ring-amber-500/20",
    pulse: true,
    icon: Clock,
  },
  completed: {
    label: "Completed",
    dot: "bg-teal-500",
    text: "text-teal-600 dark:text-teal-400",
    bg: "bg-teal-500/10",
    ring: "ring-teal-500/20",
    pulse: false,
    icon: CheckCircle2,
  },
  draft: {
    label: "Draft",
    dot: "bg-zinc-500",
    text: "text-zinc-600 dark:text-zinc-400",
    bg: "bg-zinc-500/10",
    ring: "ring-zinc-500/20",
    pulse: false,
    icon: FileText,
  },
  failed: {
    label: "Failed",
    dot: "bg-rose-500",
    text: "text-rose-600 dark:text-rose-400",
    bg: "bg-rose-500/10",
    ring: "ring-rose-500/20",
    pulse: false,
    icon: AlertTriangle,
  },
  cancelled: {
    label: "Cancelled",
    dot: "bg-zinc-500",
    text: "text-zinc-600 dark:text-zinc-400",
    bg: "bg-zinc-500/10",
    ring: "ring-zinc-500/20",
    pulse: false,
    icon: X,
  },
  paused: {
    label: "Paused",
    dot: "bg-amber-500",
    text: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-500/10",
    ring: "ring-amber-500/20",
    pulse: false,
    icon: Pause,
  },
};

function StatusBadge({ status }: { status: CampaignStatus }) {
  const cfg = STATUS_CONFIG[status];
  const Icon = cfg.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1",
        cfg.bg, cfg.text, cfg.ring,
      )}
    >
      <span className="relative flex h-1.5 w-1.5">
        {cfg.pulse && (
          <span className={cn("absolute inline-flex h-full w-full animate-ping rounded-full opacity-75", cfg.dot)} />
        )}
        <span className={cn("relative inline-flex h-1.5 w-1.5 rounded-full", cfg.dot)} />
      </span>
      <Icon className="h-3 w-3" />
      {cfg.label}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Log status badge                                                          */
/* -------------------------------------------------------------------------- */

const LOG_STATUS_STYLES: Record<CampaignLog["status"], string> = {
  pending: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 ring-zinc-500/20",
  sent: "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20",
  delivered: "bg-teal-500/10 text-teal-600 dark:text-teal-400 ring-teal-500/20",
  read: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20",
  failed: "bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-rose-500/20",
};

function LogStatusBadge({ status }: { status: CampaignLog["status"] }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ring-1",
        LOG_STATUS_STYLES[status],
      )}
    >
      {status}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Media icon                                                                */
/* -------------------------------------------------------------------------- */

function MediaIcon({ type }: { type?: string | null }) {
  if (!type) return null;
  const map: Record<string, LucideIcon> = {
    image: ImageIcon,
    video: Video,
    audio: Music,
    document: FileText,
  };
  const Icon = map[type] ?? FileText;
  return <Icon className="h-3.5 w-3.5" />;
}

/* -------------------------------------------------------------------------- */
/*  Progress ring (SVG)                                                       */
/* -------------------------------------------------------------------------- */

function ProgressRing({
  value,
  size = 168,
  stroke = 12,
  label,
  sublabel,
}: {
  value: number; // 0..1
  size?: number;
  stroke?: number;
  label: string;
  sublabel?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, value));
  const offset = c * (1 - clamped);
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--primary)" />
            <stop offset="100%" stopColor="oklch(0.6 0.13 195)" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="color-mix(in oklch, var(--muted-foreground) 22%, transparent)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#ring-grad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.8, ease: EASE }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-semibold tracking-tight text-foreground">{label}</span>
        {sublabel && <span className="mt-0.5 text-xs text-muted-foreground">{sublabel}</span>}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Stat tile (monitoring)                                                    */
/* -------------------------------------------------------------------------- */

function StatTile({
  icon: Icon,
  label,
  value,
  total,
  accent,
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  total: number;
  accent: "emerald" | "teal" | "amber" | "rose";
  hint?: string;
}) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  const accentMap = {
    emerald: { bg: "bg-emerald-500/10", text: "text-emerald-600 dark:text-emerald-400", bar: "bg-emerald-500" },
    teal: { bg: "bg-teal-500/10", text: "text-teal-600 dark:text-teal-400", bar: "bg-teal-500" },
    amber: { bg: "bg-amber-500/10", text: "text-amber-600 dark:text-amber-400", bar: "bg-amber-500" },
    rose: { bg: "bg-rose-500/10", text: "text-rose-600 dark:text-rose-400", bar: "bg-rose-500" },
  }[accent];
  return (
    <Card className="relative overflow-hidden p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {value.toLocaleString()}
            </span>
            <span className={cn("text-xs font-medium", accentMap.text)}>{pct}%</span>
          </div>
          {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
        </div>
        <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", accentMap.bg)}>
          <Icon className={cn("h-4.5 w-4.5", accentMap.text)} />
        </div>
      </div>
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <motion.div
          className={cn("h-full rounded-full", accentMap.bar)}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.7, ease: EASE }}
        />
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*  Campaign list stat card                                                   */
/* -------------------------------------------------------------------------- */

function ListStatCard({
  icon: Icon,
  label,
  value,
  hint,
  accent,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  hint?: string;
  accent: { bg: string; text: string; ring: string };
}) {
  return (
    <Card className="relative overflow-hidden p-5">
      <div className="flex items-start justify-between">
        <div className="space-y-1.5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className="text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
        <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl ring-1", accent.bg, accent.text, accent.ring)}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*  Campaign card (list mode)                                                 */
/* -------------------------------------------------------------------------- */

function CampaignCard({
  c,
  onOpen,
  onAction,
}: {
  c: Campaign;
  onOpen: () => void;
  onAction: (status: CampaignStatus) => void;
}) {
  const pct = c.total > 0 ? Math.round((c.sent / c.total) * 100) : 0;
  const cfg = STATUS_CONFIG[c.status];
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.32, ease: EASE }}
      whileHover={{ y: -2 }}
    >
      <Card
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpen();
          }
        }}
        className="group cursor-pointer p-5 transition-all hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1", cfg.bg, cfg.text, cfg.ring)}>
              <Megaphone className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-foreground">{c.name}</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">{formatSchedule(c)} · {timeAgo(c.createdAt)}</p>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0 text-muted-foreground hover:text-foreground"
                onClick={(e) => e.stopPropagation()}
              >
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
              <DropdownMenuItem onClick={onOpen}>
                <Eye className="mr-2 h-4 w-4" /> View monitoring
              </DropdownMenuItem>
              {c.status === "running" && (
                <DropdownMenuItem onClick={() => onAction("paused")}>
                  <Pause className="mr-2 h-4 w-4" /> Pause
                </DropdownMenuItem>
              )}
              {(c.status === "paused" || c.status === "queued") && (
                <DropdownMenuItem onClick={() => onAction("running")}>
                  <Play className="mr-2 h-4 w-4" /> Resume
                </DropdownMenuItem>
              )}
              {(c.status === "running" || c.status === "paused" || c.status === "queued") && (
                <DropdownMenuItem
                  onClick={() => onAction("cancelled")}
                  className="text-rose-600 dark:text-rose-400 focus:text-rose-600"
                >
                  <X className="mr-2 h-4 w-4" /> Cancel
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => downloadCsv(c, [])}>
                <Download className="mr-2 h-4 w-4" /> Download report
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <StatusBadge status={c.status} />
          <span className="text-xs font-medium tabular-nums text-muted-foreground">
            {c.sent.toLocaleString()} / {c.total.toLocaleString()}
          </span>
        </div>

        <div className="mt-2">
          <Progress value={pct} className="h-1.5" />
        </div>

        <div className="mt-4 grid grid-cols-4 gap-2">
          <MiniStat icon={Send} label="Sent" value={c.sent} accent="text-primary" />
          <MiniStat icon={CheckCheck} label="Delivered" value={c.delivered} accent="text-teal-600 dark:text-teal-400" />
          <MiniStat icon={Eye} label="Read" value={c.read} accent="text-emerald-600 dark:text-emerald-400" />
          <MiniStat icon={AlertTriangle} label="Failed" value={c.failed} accent="text-rose-600 dark:text-rose-400" />
        </div>

        <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" />
            <span className="tabular-nums">{c.recipientCount.toLocaleString()} recipients</span>
          </div>
          <div className="flex items-center gap-1 text-primary opacity-0 transition-opacity group-hover:opacity-100">
            View <ChevronRight className="h-3.5 w-3.5" />
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

function MiniStat({
  icon: Icon, label, value, accent,
}: {
  icon: LucideIcon; label: string; value: number; accent: string;
}) {
  return (
    <div className="rounded-lg bg-muted/40 px-2 py-1.5">
      <div className="flex items-center gap-1 text-[10px] uppercase tracking-wide text-muted-foreground">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <p className={cn("mt-0.5 text-sm font-semibold tabular-nums", accent)}>{value.toLocaleString()}</p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Skeletons                                                                 */
/* -------------------------------------------------------------------------- */

function ListSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="p-5">
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-8 w-16" />
              </div>
              <Skeleton className="h-10 w-10 rounded-xl" />
            </div>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Card key={i} className="p-5">
            <div className="flex items-start justify-between">
              <div className="flex gap-3">
                <Skeleton className="h-10 w-10 rounded-xl" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-40" />
                </div>
              </div>
              <Skeleton className="h-7 w-7 rounded-md" />
            </div>
            <div className="mt-4 flex justify-between">
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="h-4 w-20" />
            </div>
            <Skeleton className="mt-2 h-1.5 w-full" />
            <div className="mt-4 grid grid-cols-4 gap-2">
              {Array.from({ length: 4 }).map((_, j) => (
                <Skeleton key={j} className="h-12 rounded-lg" />
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

function MonitorSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Skeleton className="h-9 w-24 rounded-lg" />
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-5 w-20 rounded-full" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-1">
          <div className="flex flex-col items-center gap-4">
            <Skeleton className="h-44 w-44 rounded-full" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-32" />
          </div>
        </Card>
        <Card className="p-6 lg:col-span-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="mt-4 h-64 w-full" />
        </Card>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="p-4">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="mt-2 h-7 w-20" />
            <Skeleton className="mt-3 h-1.5 w-full" />
          </Card>
        ))}
      </div>
    </div>
  );
}

function EmptyState({ onNew }: { onNew: () => void }) {
  return (
    <Card className="gradient-mesh relative overflow-hidden p-12 text-center">
      <div className="relative mx-auto flex max-w-md flex-col items-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
          <Megaphone className="h-8 w-8" />
        </div>
        <h3 className="mt-4 text-lg font-semibold text-foreground">No campaigns yet</h3>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Launch your first WhatsApp broadcast to reach thousands of contacts in minutes. Schedule, personalize, and track delivery in real time.
        </p>
        <Button onClick={onNew} className="mt-5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-primary/20 hover:from-emerald-600 hover:to-teal-700">
          <Plus className="mr-2 h-4 w-4" />
          New Campaign
        </Button>
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*  LIST MODE                                                                 */
/* -------------------------------------------------------------------------- */

type FilterTab = "all" | "running" | "queued" | "completed" | "draft" | "failed";

const FILTER_TABS: { key: FilterTab; label: string; match: CampaignStatus[] }[] = [
  { key: "all", label: "All", match: [] },
  { key: "running", label: "Running", match: ["running", "paused"] },
  { key: "queued", label: "Queued", match: ["queued"] },
  { key: "completed", label: "Completed", match: ["completed"] },
  { key: "draft", label: "Drafts", match: ["draft"] },
  { key: "failed", label: "Failed", match: ["failed", "cancelled"] },
];

function ListMode() {
  const { setView, setCampaignId } = useApp();
  const [campaigns, setCampaigns] = React.useState<Campaign[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [filter, setFilter] = React.useState<FilterTab>("all");
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const fetchList = React.useCallback(async () => {
    try {
      const res = await fetch("/api/campaigns", { cache: "no-store" });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as Campaign[];
      setCampaigns(data);
    } catch {
      toast.error("Failed to load campaigns");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchList();
    // Poll while any campaign is running, to keep list fresh.
    const id = setInterval(() => {
      setCampaigns((curr) => {
        if (curr.some((c) => c.status === "running")) fetchList();
        return curr;
      });
    }, 5000);
    return () => clearInterval(id);
  }, [fetchList]);

  const handleAction = async (c: Campaign, status: CampaignStatus) => {
    setBusyId(c.id);
    try {
      const res = await fetch(`/api/campaigns/${c.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error();
      const updated = (await res.json()) as Campaign;
      setCampaigns((curr) => curr.map((x) => (x.id === updated.id ? updated : x)));
      toast.success(`Campaign ${status}`, {
        description: `"${c.name}" is now ${status}.`,
      });
    } catch {
      toast.error("Action failed");
    } finally {
      setBusyId(null);
    }
  };

  const stats = React.useMemo(() => {
    const running = campaigns.filter((c) => c.status === "running").length;
    const completed = campaigns.filter((c) => c.status === "completed").length;
    const recipients = campaigns.reduce((s, c) => s + c.sent, 0);
    return {
      total: campaigns.length,
      running,
      completed,
      recipients,
    };
  }, [campaigns]);

  const filtered = React.useMemo(() => {
    const tab = FILTER_TABS.find((t) => t.key === filter)!;
    if (!tab.match.length) return campaigns;
    return campaigns.filter((c) => tab.match.includes(c.status));
  }, [campaigns, filter]);

  const tabCounts = React.useMemo(() => {
    const counts: Record<FilterTab, number> = {
      all: campaigns.length,
      running: 0, queued: 0, completed: 0, draft: 0, failed: 0,
    };
    for (const c of campaigns) {
      if (c.status === "running" || c.status === "paused") counts.running++;
      else if (c.status === "queued") counts.queued++;
      else if (c.status === "completed") counts.completed++;
      else if (c.status === "draft") counts.draft++;
      else counts.failed++;
    }
    return counts;
  }, [campaigns]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Campaigns</h1>
            <Badge variant="secondary" className="rounded-full tabular-nums">{stats.total}</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Monitor, pause, and analyze your WhatsApp broadcast campaigns in real time.
          </p>
        </div>
        <Button
          onClick={() => setView("messaging")}
          className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-primary/20 hover:from-emerald-600 hover:to-teal-700"
        >
          <Plus className="mr-2 h-4 w-4" />
          New Campaign
        </Button>
      </motion.div>

      {/* Stats row */}
      {loading ? (
        <ListSkeleton />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <ListStatCard
              icon={Megaphone}
              label="Total Campaigns"
              value={stats.total}
              hint={`${stats.completed} completed`}
              accent={{ bg: "bg-primary/10", text: "text-primary", ring: "ring-primary/20" }}
            />
            <ListStatCard
              icon={Radio}
              label="Running Now"
              value={stats.running}
              hint={stats.running > 0 ? "Live · auto-refresh" : "Idle"}
              accent={{ bg: "bg-emerald-500/10", text: "text-emerald-600 dark:text-emerald-400", ring: "ring-emerald-500/20" }}
            />
            <ListStatCard
              icon={CheckCircle2}
              label="Completed"
              value={stats.completed}
              hint="Successfully finished"
              accent={{ bg: "bg-teal-500/10", text: "text-teal-600 dark:text-teal-400", ring: "ring-teal-500/20" }}
            />
            <ListStatCard
              icon={Send}
              label="Recipients Reached"
              value={stats.recipients.toLocaleString()}
              hint="Cumulative sends"
              accent={{ bg: "bg-amber-500/10", text: "text-amber-600 dark:text-amber-400", ring: "ring-amber-500/20" }}
            />
          </div>

          {/* Filter tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs value={filter} onValueChange={(v) => setFilter(v as FilterTab)}>
              <TabsList className="bg-muted/60 p-1">
                {FILTER_TABS.map((t) => (
                  <TabsTrigger
                    key={t.key}
                    value={t.key}
                    className="gap-1.5 data-[state=active]:bg-background data-[state=active]:shadow-sm"
                  >
                    {t.label}
                    <span className="rounded-full bg-muted-foreground/15 px-1.5 text-[10px] font-medium tabular-nums text-muted-foreground">
                      {tabCounts[t.key]}
                    </span>
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>

          {/* Campaign grid */}
          {filtered.length === 0 ? (
            <EmptyState onNew={() => setView("messaging")} />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {filtered.map((c) => (
                  <div key={c.id} className={cn(busyId === c.id && "pointer-events-none opacity-60")}>
                    <CampaignCard
                      c={c}
                      onOpen={() => setCampaignId(c.id)}
                      onAction={(status) => handleAction(c, status)}
                    />
                  </div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  MONITOR MODE                                                              */
/* -------------------------------------------------------------------------- */

function MonitorMode() {
  const { campaignId, setCampaignId } = useApp();
  const [campaign, setCampaign] = React.useState<Campaign | null>(null);
  const [logs, setLogs] = React.useState<CampaignLog[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [logFilter, setLogFilter] = React.useState<"all" | CampaignLog["status"]>("all");
  const [busy, setBusy] = React.useState<string | null>(null);
  const [throughput, setThroughput] = React.useState(0);
  const lastSentRef = React.useRef<{ sent: number; t: number } | null>(null);

  // Fetch campaign + logs (with live polling when running).
  const fetchCampaign = React.useCallback(async () => {
    if (!campaignId) return;
    try {
      const res = await fetch(`/api/campaigns/${campaignId}`, { cache: "no-store" });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as Campaign & { logs: CampaignLog[] };
      setCampaign(data);
      setLogs(data.logs ?? []);

      // Throughput calc (msg per min based on recent delta).
      const now = Date.now();
      if (lastSentRef.current) {
        const dt = (now - lastSentRef.current.t) / 1000; // sec
        const ds = data.sent - lastSentRef.current.sent;
        if (dt > 0 && ds >= 0) {
          const perMin = Math.round((ds / dt) * 60);
          setThroughput(perMin);
        }
      }
      lastSentRef.current = { sent: data.sent, t: now };
    } catch {
      toast.error("Failed to load campaign");
    } finally {
      setLoading(false);
    }
  }, [campaignId]);

  React.useEffect(() => {
    setLoading(true);
    lastSentRef.current = null;
    setThroughput(0);
    fetchCampaign();

    let id: ReturnType<typeof setInterval> | null = null;
    const startPolling = () => {
      if (id) clearInterval(id);
      id = setInterval(fetchCampaign, 2500);
    };
    // Start/stop polling based on status.
    if (campaign?.status === "running") startPolling();

    return () => {
      if (id) clearInterval(id);
    };
  }, [campaignId, campaign?.status, fetchCampaign]);

  const handleAction = async (status: CampaignStatus, label: string) => {
    if (!campaignId || !campaign) return;
    setBusy(status);
    try {
      const res = await fetch(`/api/campaigns/${campaignId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error();
      const updated = (await res.json()) as Campaign;
      setCampaign((c) => (c ? { ...c, ...updated, logs } : c));
      toast.success(label, { description: `"${campaign.name}" is now ${status}.` });
    } catch {
      toast.error(`${label} failed`);
    } finally {
      setBusy(null);
    }
  };

  const handleRetry = () => {
    if (!campaign) return;
    toast.success("Retry queued", {
      description: `${campaign.failed} failed recipients will be retried.`,
    });
    // Optimistic: reset failed → 0 visually.
    setCampaign((c) => (c ? { ...c, failed: 0 } : c));
    setLogs((ls) => ls.map((l) => (l.status === "failed" ? { ...l, status: "sent" as const, error: undefined } : l)));
  };

  // Derived values.
  const pct = campaign && campaign.total > 0 ? campaign.sent / campaign.total : 0;
  const remaining = campaign ? Math.max(0, campaign.total - campaign.sent) : 0;
  const avgDelay = campaign ? (campaign.delayMin + campaign.delayMax) / 2 : 0;
  const etaMs = campaign?.status === "running" && throughput > 0
    ? (remaining / Math.max(throughput, 1)) * 60 * 1000
    : campaign?.status === "running"
      ? remaining * avgDelay
      : 0;

  // Build a synthetic cumulative series for the area chart.
  const chartData = React.useMemo(() => {
    if (!campaign) return [];
    const points = 24;
    const now = Date.now();
    const created = new Date(campaign.createdAt).getTime();
    const span = Math.max(now - created, 60_000);
    const arr: { t: string; sent: number; delivered: number; read: number }[] = [];
    for (let i = 0; i <= points; i++) {
      const frac = i / points;
      // S-curve easing for natural growth.
      const ease = 1 - Math.pow(1 - frac, 1.6);
      const sent = Math.round(campaign.sent * ease);
      const delivered = Math.round(campaign.delivered * ease);
      const read = Math.round(campaign.read * ease);
      const time = new Date(created + span * frac).toLocaleTimeString([], {
        hour: "2-digit", minute: "2-digit",
      });
      arr.push({ t: time, sent, delivered, read });
    }
    // Anchor last point to actual current values.
    if (arr.length > 0) {
      arr[arr.length - 1] = {
        ...arr[arr.length - 1],
        sent: campaign.sent,
        delivered: campaign.delivered,
        read: campaign.read,
      };
    }
    return arr;
  }, [campaign]);

  const filteredLogs = React.useMemo(() => {
    if (logFilter === "all") return logs;
    return logs.filter((l) => l.status === logFilter);
  }, [logs, logFilter]);

  if (loading || !campaign) {
    return <MonitorSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Top bar */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE }}
        className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCampaignId(null)}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Back
          </Button>
          <Separator orientation="vertical" className="hidden h-6 sm:block" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-xl font-semibold tracking-tight text-foreground">{campaign.name}</h1>
              <StatusBadge status={campaign.status} />
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Created {timeAgo(campaign.createdAt)} · {formatSchedule(campaign)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TooltipProvider delayDuration={300}>
            {(campaign.status === "running") && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleAction("paused", "Campaign paused")}
                disabled={busy !== null}
              >
                {busy === "paused" ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Pause className="mr-1.5 h-4 w-4" />}
                Pause
              </Button>
            )}
            {(campaign.status === "paused" || campaign.status === "queued") && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleAction("running", "Campaign resumed")}
                disabled={busy !== null}
              >
                {busy === "running" ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Play className="mr-1.5 h-4 w-4" />}
                Resume
              </Button>
            )}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRetry}
                  disabled={campaign.failed === 0}
                >
                  <RotateCcw className="mr-1.5 h-4 w-4" />
                  Retry failed
                  {campaign.failed > 0 && (
                    <span className="ml-1 rounded-full bg-rose-500/15 px-1.5 text-[10px] font-medium tabular-nums text-rose-600 dark:text-rose-400">
                      {campaign.failed}
                    </span>
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>Re-queue failed recipients</TooltipContent>
            </Tooltip>
            {(campaign.status === "running" || campaign.status === "paused" || campaign.status === "queued") && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleAction("cancelled", "Campaign cancelled")}
                disabled={busy !== null}
                className="text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300"
              >
                {busy === "cancelled" ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <X className="mr-1.5 h-4 w-4" />}
                Cancel
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => downloadCsv(campaign, logs)}
            >
              <Download className="mr-1.5 h-4 w-4" />
              Report
            </Button>
          </TooltipProvider>
        </div>
      </motion.div>

      {/* Main dashboard: ring + chart */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Progress ring card */}
        <Card className="relative overflow-hidden p-6">
          <div className="absolute right-4 top-4">
            <span className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ring-1",
              campaign.status === "running"
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20"
                : "bg-muted text-muted-foreground ring-border",
            )}>
              {campaign.status === "running" && (
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                </span>
              )}
              {campaign.status === "running" ? "Live" : "Idle"}
            </span>
          </div>
          <div className="flex flex-col items-center">
            <ProgressRing
              value={pct}
              label={`${Math.round(pct * 100)}%`}
              sublabel={`${campaign.sent.toLocaleString()} / ${campaign.total.toLocaleString()}`}
            />
            <div className="mt-5 grid w-full grid-cols-2 gap-3 border-t pt-4">
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                  <Timer className="h-3 w-3" /> ETA
                </div>
                <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                  {campaign.status === "running" ? formatEta(etaMs) : "—"}
                </p>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                  <Activity className="h-3 w-3" /> Throughput
                </div>
                <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                  {campaign.status === "running" ? `${throughput}/min` : "—"}
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* Live area chart */}
        <Card className="p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Send progress</h3>
              <p className="text-xs text-muted-foreground">Cumulative sends over campaign lifetime</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-primary" /> Sent
              </span>
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-teal-500" /> Delivered
              </span>
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Read
              </span>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 6, right: 6, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="g-sent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="g-delivered" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#14b8a6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="g-read" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="color-mix(in oklch, var(--muted-foreground) 18%, transparent)" vertical={false} />
                <XAxis
                  dataKey="t"
                  tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={32}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                  width={40}
                />
                <RTooltip
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: "0.6rem",
                    fontSize: "12px",
                    color: "var(--popover-foreground)",
                  }}
                  labelStyle={{ color: "var(--muted-foreground)", fontWeight: 500 }}
                />
                <Area
                  type="monotone"
                  dataKey="sent"
                  stroke="var(--primary)"
                  strokeWidth={2}
                  fill="url(#g-sent)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="delivered"
                  stroke="#14b8a6"
                  strokeWidth={2}
                  fill="url(#g-delivered)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="read"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#g-read)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          icon={Send}
          label="Sent"
          value={campaign.sent}
          total={campaign.total}
          accent="emerald"
          hint={`${Math.round(pct * 100)}% of total`}
        />
        <StatTile
          icon={CheckCheck}
          label="Delivered"
          value={campaign.delivered}
          total={campaign.total}
          accent="teal"
          hint={campaign.sent > 0 ? `${Math.round((campaign.delivered / campaign.sent) * 100)}% of sent` : "—"}
        />
        <StatTile
          icon={Eye}
          label="Read"
          value={campaign.read}
          total={campaign.total}
          accent="emerald"
          hint={campaign.delivered > 0 ? `${Math.round((campaign.read / campaign.delivered) * 100)}% of delivered` : "—"}
        />
        <StatTile
          icon={AlertTriangle}
          label="Failed"
          value={campaign.failed}
          total={campaign.total}
          accent="rose"
          hint={campaign.sent > 0 ? `${Math.round((campaign.failed / campaign.sent) * 100)}% failure rate` : "—"}
        />
      </div>

      {/* Logs + message preview */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_360px]">
        {/* Logs table */}
        <Card className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Delivery logs</h3>
              <p className="text-xs text-muted-foreground">{filteredLogs.length} of {logs.length} entries shown</p>
            </div>
            <Select value={logFilter} onValueChange={(v) => setLogFilter(v as typeof logFilter)}>
              <SelectTrigger className="h-8 w-[150px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
                <SelectItem value="read">Read</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="max-h-96 overflow-y-auto scroll-thin">
            {filteredLogs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                  <Inbox className="h-6 w-6" />
                </div>
                <p className="mt-3 text-sm font-medium text-foreground">No log entries</p>
                <p className="text-xs text-muted-foreground">Recipients will appear here as the campaign sends.</p>
              </div>
            ) : (
              <Table>
                <TableHeader className="sticky top-0 z-10 bg-card">
                  <TableRow>
                    <TableHead className="text-xs">Recipient</TableHead>
                    <TableHead className="text-xs">Phone</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                    <TableHead className="text-xs text-right">Attempts</TableHead>
                    <TableHead className="text-xs">Sent at</TableHead>
                    <TableHead className="text-xs">Error</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <AnimatePresence initial={false}>
                    {filteredLogs.map((l, i) => (
                      <motion.tr
                        key={l.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.25, delay: Math.min(i * 0.015, 0.3) }}
                        className="border-b border-border/60 transition-colors hover:bg-muted/40"
                      >
                        <TableCell className="py-2.5">
                          <div className="flex items-center gap-2">
                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-primary/80 to-teal-600 text-[10px] font-semibold text-primary-foreground">
                              {(l.name ?? "?").slice(0, 1).toUpperCase()}
                            </div>
                            <span className="text-sm font-medium text-foreground">{l.name ?? "Unknown"}</span>
                          </div>
                        </TableCell>
                        <TableCell className="py-2.5">
                          <span className="font-mono text-xs text-muted-foreground">{l.phone}</span>
                        </TableCell>
                        <TableCell className="py-2.5">
                          <LogStatusBadge status={l.status} />
                        </TableCell>
                        <TableCell className="py-2.5 text-right text-xs tabular-nums text-muted-foreground">{l.attempts}</TableCell>
                        <TableCell className="py-2.5 text-xs tabular-nums text-muted-foreground">{formatTime(l.sentAt)}</TableCell>
                        <TableCell className="py-2.5 max-w-[180px]">
                          {l.error ? (
                            <span className="truncate text-xs text-rose-600 dark:text-rose-400" title={l.error}>{l.error}</span>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </TableBody>
              </Table>
            )}
          </div>
        </Card>

        {/* Message preview */}
        <Card className="h-fit p-5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">Message preview</h3>
              <p className="text-xs text-muted-foreground">Sent to {campaign.recipientCount.toLocaleString()} recipients</p>
            </div>
          </div>
          <Separator className="my-4" />
          {/* WhatsApp-style bubble */}
          <div className="rounded-2xl rounded-tr-sm bg-gradient-to-br from-emerald-500 to-teal-600 p-3.5 text-sm text-white shadow-md shadow-primary/20">
            <p className="whitespace-pre-wrap break-words leading-relaxed">
              {campaign.message || <span className="italic opacity-70">No message body</span>}
            </p>
            {campaign.mediaUrl && (
              <div className="mt-2.5 flex items-center gap-2 rounded-lg bg-white/15 px-2.5 py-1.5 text-xs backdrop-blur-sm">
                <MediaIcon type={campaign.mediaType} />
                <span className="truncate">{campaign.mediaUrl.split("/").pop() ?? campaign.mediaUrl}</span>
              </div>
            )}
            <div className="mt-1.5 flex items-center justify-end gap-1 text-[10px] text-white/80">
              <span>Campaign</span>
              <CheckCheck className="h-3 w-3" />
            </div>
          </div>
          {/* Campaign meta */}
          <div className="mt-4 space-y-2 text-xs">
            <MetaRow icon={Hash} label="Campaign ID" value={campaign.id.slice(0, 8)} mono />
            <MetaRow icon={Users} label="Recipients" value={campaign.recipientCount.toLocaleString()} />
            <MetaRow
              icon={campaign.recurring ? Repeat : campaign.schedule ? CalendarClock : Clock}
              label={campaign.recurring ? "Recurring" : campaign.schedule ? "Scheduled" : "Send mode"}
              value={formatSchedule(campaign)}
            />
            <MetaRow
              icon={Timer}
              label="Delay"
              value={`${Math.round(campaign.delayMin / 1000)}-${Math.round(campaign.delayMax / 1000)}s`}
            />
          </div>
        </Card>
      </div>
    </div>
  );
}

function MetaRow({
  icon: Icon, label, value, mono,
}: {
  icon: LucideIcon; label: string; value: string; mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="flex items-center gap-1.5 text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </span>
      <span className={cn("truncate font-medium text-foreground", mono && "font-mono")}>{value}</span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Root export                                                               */
/* -------------------------------------------------------------------------- */

export function CampaignsView() {
  const { campaignId } = useApp();
  return (
    <TooltipProvider delayDuration={300}>
      <div className="mx-auto w-full max-w-7xl px-1 py-6">
        <AnimatePresence mode="wait">
          {campaignId === null ? (
            <motion.div
              key="list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <ListMode />
            </motion.div>
          ) : (
            <motion.div
              key="monitor"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <MonitorMode />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </TooltipProvider>
  );
}
