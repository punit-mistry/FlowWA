"use client";

import * as React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart,
  Pie, PieChart, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis, Legend,
} from "recharts";
import {
  Smartphone, MessageSquare, Send, Users, Workflow, Ticket, UserPlus, AlertTriangle,
  TrendingUp, TrendingDown, ArrowUpRight, Activity, Zap, type LucideIcon,
} from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useApp, type User } from "@/lib/store";
import { toast } from "sonner";

const ICONS: Record<string, LucideIcon> = {
  Smartphone, MessageSquare, Send, Users, Workflow, Ticket, UserPlus, AlertTriangle,
};

interface DashboardData {
  stats: { label: string; value: string; delta: number; icon: string; accent: string }[];
  charts: {
    messagesPerDay: { date: string; inbound: number; outbound: number }[];
    campaignAnalytics: { name: string; sent: number; delivered: number; read: number; failed: number }[];
    ticketAnalytics: { name: string; value: number }[];
    replyTimes: { date: string; minutes: number }[];
  };
  activity: { id: string; type: string; message: string; createdAt: string }[];
  counts: { chats: number; contacts: number; campaigns: number; flows: number; tickets: number };
}

const ACCENT_STYLES: Record<string, { bg: string; text: string; ring: string }> = {
  emerald: { bg: "bg-emerald-500/10", text: "text-emerald-500", ring: "ring-emerald-500/20" },
  teal: { bg: "bg-teal-500/10", text: "text-teal-500", ring: "ring-teal-500/20" },
  amber: { bg: "bg-amber-500/10", text: "text-amber-500", ring: "ring-amber-500/20" },
  violet: { bg: "bg-violet-500/10", text: "text-violet-500", ring: "ring-violet-500/20" },
  rose: { bg: "bg-rose-500/10", text: "text-rose-500", ring: "ring-rose-500/20" },
  cyan: { bg: "bg-cyan-500/10", text: "text-cyan-500", ring: "ring-cyan-500/20" },
  lime: { bg: "bg-lime-500/10", text: "text-lime-500", ring: "ring-lime-500/20" },
  orange: { bg: "bg-orange-500/10", text: "text-orange-500", ring: "ring-orange-500/20" },
};

const PIE_COLORS = ["#10b981", "#14b8a6", "#f59e0b", "#8b5cf6", "#ef4444"];

const ACTIVITY_ICONS: Record<string, { icon: LucideIcon; color: string }> = {
  "session.connected": { icon: Smartphone, color: "text-emerald-500 bg-emerald-500/10" },
  "session.disconnected": { icon: Smartphone, color: "text-rose-500 bg-rose-500/10" },
  "campaign.sent": { icon: Send, color: "text-teal-500 bg-teal-500/10" },
  "campaign.failed": { icon: AlertTriangle, color: "text-amber-500 bg-amber-500/10" },
  "flow.published": { icon: Workflow, color: "text-violet-500 bg-violet-500/10" },
  "ticket.created": { icon: Ticket, color: "text-cyan-500 bg-cyan-500/10" },
  "ticket.resolved": { icon: Ticket, color: "text-emerald-500 bg-emerald-500/10" },
  "chat.assigned": { icon: Users, color: "text-lime-500 bg-lime-500/10" },
  "contact.imported": { icon: UserPlus, color: "text-orange-500 bg-orange-500/10" },
};

function timeAgo(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export function DashboardView() {
  const [data, setData] = React.useState<DashboardData | null>(null);
  const { setView, user } = useApp();

  React.useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then(setData)
      .catch(() => toast.error("Failed to load dashboard"));
  }, []);

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  })();

  const name = user?.name?.split(" ")[0] ?? "there";

  if (!data) return <DashboardSkeleton />;

  return (
    <div className="h-full overflow-y-auto scroll-thin">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-balance">{greeting}, {name} 👋</h1>
            <p className="text-sm text-muted-foreground mt-1">Here's what's happening across your workspace today.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setView("analytics")}>
              <Activity className="w-4 h-4 mr-1.5" /> View analytics
            </Button>
            <Button size="sm" onClick={() => setView("messaging")}>
              <Send className="w-4 h-4 mr-1.5" /> New campaign
            </Button>
          </div>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
          {data.stats.map((s, i) => {
            const Icon = ICONS[s.icon] ?? Activity;
            const a = ACCENT_STYLES[s.accent] ?? ACCENT_STYLES.emerald;
            const positive = s.delta >= 0;
            return (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04, duration: 0.4 }}
              >
                <Card className="p-4 sm:p-5 hover:shadow-md transition-shadow group relative overflow-hidden">
                  <div className={cn("absolute -top-8 -right-8 w-24 h-24 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity", a.bg)} />
                  <div className="flex items-start justify-between mb-3 relative">
                    <div className={cn("w-9 h-9 rounded-lg grid place-items-center ring-1", a.bg, a.text, a.ring)}>
                      <Icon className="w-[18px] h-[18px]" />
                    </div>
                    {s.delta !== 0 && (
                      <Badge variant="secondary" className={cn("text-[10px] font-semibold gap-0.5", positive ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-rose-500/10 text-rose-600 dark:text-rose-400")}>
                        {positive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        {Math.abs(s.delta)}%
                      </Badge>
                    )}
                  </div>
                  <div className="text-2xl font-semibold tracking-tight tabular-nums">{s.value}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Messages per day */}
          <Card className="lg:col-span-2 p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold">Messages — last 14 days</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Incoming vs outgoing volume</p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />Outbound</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-teal-400" />Inbound</span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={data.charts.messagesPerDay} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="gOut" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gIn" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2dd4bf" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#2dd4bf" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} vertical={false} />
                <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                <RTooltip contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                <Area type="monotone" dataKey="outbound" stroke="#10b981" strokeWidth={2} fill="url(#gOut)" />
                <Area type="monotone" dataKey="inbound" stroke="#2dd4bf" strokeWidth={2} fill="url(#gIn)" />
              </AreaChart>
            </ResponsiveContainer>
          </Card>

          {/* Ticket distribution */}
          <Card className="p-5">
            <h3 className="font-semibold">Tickets by status</h3>
            <p className="text-xs text-muted-foreground mt-0.5 mb-2">Current distribution</p>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={data.charts.ticketAnalytics} dataKey="value" nameKey="name" innerRadius={55} outerRadius={80} paddingAngle={3}>
                  {data.charts.ticketAnalytics.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} stroke="hsl(var(--card))" strokeWidth={2} />
                  ))}
                </Pie>
                <RTooltip contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-2 gap-1.5 mt-2">
              {data.charts.ticketAnalytics.map((t, i) => (
                <div key={t.name} className="flex items-center gap-1.5 text-xs">
                  <span className="w-2 h-2 rounded-sm" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                  <span className="text-muted-foreground capitalize flex-1">{t.name}</span>
                  <span className="font-semibold tabular-nums">{t.value}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Campaign analytics + reply time */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2 p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold">Campaign performance</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Sent, delivered, read across recent campaigns</p>
              </div>
              <Button variant="ghost" size="sm" className="text-xs" onClick={() => setView("campaigns")}>View all <ArrowUpRight className="w-3.5 h-3.5 ml-1" /></Button>
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={data.charts.campaignAnalytics} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                <RTooltip contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} cursor={{ fill: "hsl(var(--muted))", opacity: 0.3 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="sent" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="delivered" fill="#14b8a6" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="read" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          <Card className="p-5">
            <h3 className="font-semibold">Avg. reply time</h3>
            <p className="text-xs text-muted-foreground mt-0.5 mb-2">Minutes — last 14 days</p>
            <div className="flex items-baseline gap-2 mb-3">
              <span className="text-3xl font-semibold tabular-nums">
                {data.charts.replyTimes.length > 0
                  ? (data.charts.replyTimes.reduce((a, b) => a + b.minutes, 0) / data.charts.replyTimes.length).toFixed(1)
                  : "—"}m
              </span>
            </div>
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={data.charts.replyTimes} margin={{ top: 5, right: 5, left: -28, bottom: 0 }}>
                <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                <RTooltip contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                <Line type="monotone" dataKey="minutes" stroke="#10b981" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        </div>

        {/* Activity feed */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold">Recent activity</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Live feed across your workspace</p>
            </div>
            <Badge variant="secondary" className="gap-1.5">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
              </span>
              Live
            </Badge>
          </div>
          <div className="space-y-1">
            {data.activity.map((a, i) => {
              const cfg = ACTIVITY_ICONS[a.type] ?? { icon: Activity, color: "text-muted-foreground bg-muted" };
              const Icon = cfg.icon;
              return (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="flex items-center gap-3 py-2 px-2 rounded-lg hover:bg-accent/50 transition-colors"
                >
                  <div className={cn("w-8 h-8 rounded-lg grid place-items-center shrink-0", cfg.color)}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0 text-sm truncate">{a.message}</div>
                  <span className="text-[11px] text-muted-foreground shrink-0 tabular-nums">{timeAgo(a.createdAt)}</span>
                </motion.div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="h-full overflow-y-auto scroll-thin">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto space-y-6">
        <div className="space-y-2">
          <div className="h-8 w-64 rounded-lg bg-muted animate-pulse" />
          <div className="h-4 w-80 rounded bg-muted animate-pulse" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-28 rounded-xl bg-muted animate-pulse" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 h-80 rounded-xl bg-muted animate-pulse" />
          <div className="h-80 rounded-xl bg-muted animate-pulse" />
        </div>
      </div>
    </div>
  );
}
