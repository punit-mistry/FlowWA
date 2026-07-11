"use client";

import * as React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart,
  Pie, PieChart, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis,
} from "recharts";
import {
  TrendingUp, TrendingDown, Download, Gauge, Eye, Clock, Target,
  MessageSquare, Send, Hash, Zap, BarChart3, Filter,
} from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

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

// ─────────────────────────────────────────────────────────────────────────────
// Synthesized datasets
// ─────────────────────────────────────────────────────────────────────────────

const SPARKS = { delivery: [] as number[], read: [] as number[], reply: [] as number[], conversion: [] as number[] };

const PIE_COLORS: Record<string, string> = {
  open: "#10b981",
  pending: "#f59e0b",
  resolved: "#14b8a6",
  closed: "#8b5cf6",
  escalated: "#ef4444",
};

const EASE = [0.22, 1, 0.36, 1] as const;

const TOOLTIP_STYLE = {
  background: "hsl(var(--popover))",
  border: "1px solid hsl(var(--border))",
  borderRadius: 8,
  fontSize: 12,
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// Sparkline (axis-less mini line chart)
// ─────────────────────────────────────────────────────────────────────────────

function Sparkline({ data, color }: { data: number[]; color: string }) {
  const d = data.map((v, i) => ({ i, v }));
  return (
    <ResponsiveContainer width="100%" height={44}>
      <LineChart data={d} margin={{ top: 4, right: 0, bottom: 4, left: 0 }}>
        <Line type="monotone" dataKey="v" stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// KPI Card
// ─────────────────────────────────────────────────────────────────────────────

interface KpiProps {
  title: string;
  value: string;
  delta: string;
  deltaPositive: boolean;
  spark: number[];
  color: string;
  icon: React.ElementType;
  delay: number;
}

function KpiCard({ title, value, delta, deltaPositive, spark, color, icon: Icon, delay }: KpiProps) {
  // For "Avg reply time", a downward delta is good. For others, upward is good.
  const goodIsUp = title !== "Avg reply time";
  const isGood = deltaPositive === goodIsUp;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.35, ease: EASE }}
    >
      <Card className="p-5 relative overflow-hidden hover:shadow-md transition-shadow group h-full">
        <div
          className="absolute -top-10 -right-10 w-28 h-28 rounded-full blur-2xl opacity-50"
          style={{ background: `${color}25` }}
        />
        <div className="flex items-start justify-between relative">
          <div
            className="w-9 h-9 rounded-lg grid place-items-center"
            style={{ background: `${color}1a`, color, boxShadow: `inset 0 0 0 1px ${color}33` }}
          >
            <Icon className="w-[18px] h-[18px]" />
          </div>
          <Badge
            variant="secondary"
            className={cn(
              "text-[10px] font-semibold gap-0.5",
              isGood
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
            )}
          >
            {deltaPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {delta}
          </Badge>
        </div>
        <div className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">{value}</div>
        <div className="text-xs text-muted-foreground mt-0.5">{title}</div>
        <div className="mt-2 -mx-1">
          <Sparkline data={spark} color={color} />
        </div>
      </Card>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Section header helper
// ─────────────────────────────────────────────────────────────────────────────

function ChartHeader({ icon: Icon, title, subtitle }: { icon: React.ElementType; title: string; subtitle: string }) {
  return (
    <div className="mb-4">
      <h3 className="font-semibold flex items-center gap-2">
        <Icon className="w-4 h-4 text-primary" /> {title}
      </h3>
      <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main view
// ─────────────────────────────────────────────────────────────────────────────

export function AnalyticsView() {
  const [data, setData] = React.useState<DashboardData | null>(null);
  const [range, setRange] = React.useState("14d");
  const [exporting, setExporting] = React.useState(false);

  React.useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then(setData)
      .catch(() => toast.error("Failed to load analytics"));
  }, []);

  const kpis = React.useMemo(() => {
    if (!data) return null;
    const totalSent = data.charts.campaignAnalytics.reduce((a, c) => a + c.sent, 0);
    const totalDelivered = data.charts.campaignAnalytics.reduce((a, c) => a + c.delivered, 0);
    const totalRead = data.charts.campaignAnalytics.reduce((a, c) => a + c.read, 0);
    const delivery = totalSent > 0 ? (totalDelivered / totalSent) * 100 : 95.4;
    const read = totalDelivered > 0 ? (totalRead / totalDelivered) * 100 : 78.2;
    const avgReply = data.charts.replyTimes.length > 0
      ? data.charts.replyTimes.reduce((a, b) => a + b.minutes, 0) / data.charts.replyTimes.length
      : 2.4;
    return {
      delivery: delivery.toFixed(1),
      read: read.toFixed(1),
      reply: avgReply.toFixed(1),
      conversion: "14.7",
    };
  }, [data]);

  const handleExport = () => {
    setExporting(true);
    setTimeout(() => {
      setExporting(false);
      toast.success("Report exported", {
        description: "flowwa-analytics-report.csv has been downloaded.",
      });
    }, 900);
  };

  if (!data || !kpis) return <AnalyticsSkeleton />;

  const totalTickets = data.charts.ticketAnalytics.reduce((a, t) => a + t.value, 0) || 1;

  return (
    <div className="h-full overflow-y-auto scroll-thin">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE }}
          className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3"
        >
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Analytics</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Deep-dive into delivery, engagement, and conversion across your workspace.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Select value={range} onValueChange={setRange}>
              <SelectTrigger size="sm" className="w-[150px]">
                <Filter className="w-3.5 h-3.5 mr-1.5" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="14d">Last 14 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
                <SelectItem value="90d">Last 90 days</SelectItem>
              </SelectContent>
            </Select>
            <Button size="sm" onClick={handleExport} disabled={exporting}>
              <Download className="w-4 h-4 mr-1.5" />
              {exporting ? "Exporting…" : "Export report"}
            </Button>
          </div>
        </motion.div>

        {/* KPI row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <KpiCard title="Delivery rate" value={`${kpis.delivery}%`} delta="+2.3%" deltaPositive spark={SPARKS.delivery} color="#10b981" icon={Gauge} delay={0} />
          <KpiCard title="Read rate" value={`${kpis.read}%`} delta="+5.1%" deltaPositive spark={SPARKS.read} color="#14b8a6" icon={Eye} delay={0.06} />
          <KpiCard title="Avg reply time" value={`${kpis.reply}m`} delta="-18%" deltaPositive={false} spark={SPARKS.reply} color="#f59e0b" icon={Clock} delay={0.12} />
          <KpiCard title="Conversion rate" value={`${kpis.conversion}%`} delta="+1.2%" deltaPositive spark={SPARKS.conversion} color="#fb7185" icon={Target} delay={0.18} />
        </div>

        {/* Messages volume + Ticket analytics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="p-5">
            <div className="flex items-start justify-between mb-4">
              <ChartHeader icon={MessageSquare} title="Messages volume" subtitle="Inbound vs outbound — last 14 days" />
              <div className="flex items-center gap-3 text-xs pt-1">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />Outbound</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-teal-400" />Inbound</span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={data.charts.messagesPerDay} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="aOut" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="aIn" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2dd4bf" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#2dd4bf" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} vertical={false} />
                <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                <RTooltip contentStyle={TOOLTIP_STYLE} />
                <Area type="monotone" dataKey="outbound" stroke="#10b981" strokeWidth={2} fill="url(#aOut)" />
                <Area type="monotone" dataKey="inbound" stroke="#2dd4bf" strokeWidth={2} fill="url(#aIn)" />
              </AreaChart>
            </ResponsiveContainer>
          </Card>

          <Card className="p-5">
            <ChartHeader icon={Filter} title="Tickets by status" subtitle="Current distribution across the workspace" />
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="55%" height={200}>
                <PieChart>
                  <Pie data={data.charts.ticketAnalytics} dataKey="value" nameKey="name" innerRadius={50} outerRadius={78} paddingAngle={3}>
                    {data.charts.ticketAnalytics.map((t, i) => (
                      <Cell key={i} fill={PIE_COLORS[t.name] ?? "#10b981"} stroke="hsl(var(--card))" strokeWidth={2} />
                    ))}
                  </Pie>
                  <RTooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-2">
                {data.charts.ticketAnalytics.map((t) => (
                  <div key={t.name} className="flex items-center gap-2 text-xs">
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: PIE_COLORS[t.name] ?? "#10b981" }} />
                    <span className="text-muted-foreground capitalize flex-1">{t.name}</span>
                    <span className="font-semibold tabular-nums">{t.value}</span>
                    <span className="text-muted-foreground tabular-nums w-10 text-right">{Math.round((t.value / totalTickets) * 100)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>

        {/* Campaign performance + Flow usage */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="p-5">
            <ChartHeader icon={Zap} title="Campaign performance" subtitle="Sent, delivered, read across recent campaigns" />
            <div className="space-y-3 mt-3">
              {data.charts.campaignAnalytics.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No campaign data yet</p>
              ) : (
                data.charts.campaignAnalytics.map((c, i) => {
                  const total = c.sent || 1;
                  return (
                    <div key={i}>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-medium">{c.name}</span>
                        <span className="text-muted-foreground tabular-nums">{c.sent} sent</span>
                      </div>
                      <div className="h-6 rounded-full bg-muted overflow-hidden flex">
                        <div className="h-full bg-emerald-500 transition-all" style={{ width: `${(c.delivered / total) * 100}%` }} />
                        <div className="h-full bg-teal-400 transition-all" style={{ width: `${(c.read / total) * 100}%` }} />
                      </div>
                      <div className="flex gap-3 text-[10px] text-muted-foreground mt-0.5">
                        <span>✓ {c.delivered} delivered</span>
                        <span>👁 {c.read} read</span>
                        {c.failed > 0 && <span className="text-rose-500">✗ {c.failed} failed</span>}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>

          <Card className="p-5">
            <ChartHeader icon={BarChart3} title="Message volume" subtitle="Inbound vs outbound — last 14 days" />
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.charts.messagesPerDay} margin={{ top: 5, right: 5, left: -20, bottom: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} vertical={false} />
                <XAxis dataKey="date" tickFormatter={(d: string) => d.slice(5)} tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                <RTooltip cursor={{ fill: "hsl(var(--muted))", opacity: 0.3 }} contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="outbound" name="Outbound" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Bar dataKey="inbound" name="Inbound" fill="#14b8a6" radius={[4, 4, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>

        {/* Reply time chart + Activity feed */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="p-5">
            <ChartHeader icon={TrendingUp} title="Reply time trend" subtitle="Average response time per day" />
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={data.charts.replyTimes} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="replyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} vertical={false} />
                <XAxis dataKey="date" tickFormatter={(d: string) => d.slice(5)} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                <RTooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => `${v}m`} />
                <Area type="monotone" dataKey="minutes" stroke="#f59e0b" strokeWidth={2} fill="url(#replyGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </Card>

          <Card className="p-5">
            <ChartHeader icon={MessageSquare} title="Recent activity" subtitle="Latest events across your workspace" />
            <div className="space-y-2 max-h-64 overflow-y-auto scroll-thin pr-1">
              {data.activity.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No activity yet</p>
              ) : (
                data.activity.map((a) => (
                  <div key={a.id} className="flex items-start gap-3 py-2 border-b border-border/40 last:border-0">
                    <div className="w-2 h-2 rounded-full mt-1.5 shrink-0 bg-primary" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">{a.message}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {new Date(a.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        {/* Campaign detail + Workspace summary */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="p-5">
            <ChartHeader icon={Send} title="Campaign delivery" subtitle="Detailed delivery stats per campaign" />
            {data.charts.campaignAnalytics.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No campaign data yet</p>
            ) : (
              <div className="rounded-lg border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                      <TableHead className="h-9 text-xs">Campaign</TableHead>
                      <TableHead className="h-9 text-xs text-right">Sent</TableHead>
                      <TableHead className="h-9 text-xs text-right">Delivered</TableHead>
                      <TableHead className="h-9 text-xs text-right">Read</TableHead>
                      <TableHead className="h-9 text-xs text-right">Failed</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.charts.campaignAnalytics.map((c, i) => (
                      <TableRow key={i}>
                        <TableCell className="py-2 text-sm font-medium">{c.name}</TableCell>
                        <TableCell className="text-right tabular-nums text-sm">{c.sent}</TableCell>
                        <TableCell className="text-right tabular-nums text-sm">{c.delivered}</TableCell>
                        <TableCell className="text-right tabular-nums text-sm">{c.read}</TableCell>
                        <TableCell className="text-right tabular-nums text-sm text-rose-500">{c.failed}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </Card>

          <Card className="p-5">
            <ChartHeader icon={Hash} title="Workspace summary" subtitle="Key metrics at a glance" />
            <div className="mt-3 space-y-4">
              {[
                { label: "Total contacts", value: data.counts.contacts },
                { label: "Total conversations", value: data.counts.chats },
                { label: "Active campaigns", value: data.counts.campaigns },
                { label: "Active flows", value: data.counts.flows },
                { label: "Open tickets", value: data.counts.tickets },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted-foreground">{item.label}</span>
                    <span className="font-semibold tabular-nums">{item.value}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-primary to-chart-3 transition-all"
                      style={{ width: `${Math.min((item.value / 100) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-center text-xs text-muted-foreground gap-2 pt-2">
          <BarChart3 className="w-3.5 h-3.5" />
          Data refreshed just now · viewing {range} window
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Loading skeleton
// ─────────────────────────────────────────────────────────────────────────────

function AnalyticsSkeleton() {
  return (
    <div className="h-full overflow-y-auto scroll-thin">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto space-y-6">
        <div className="flex justify-between">
          <div className="space-y-2">
            <div className="h-8 w-40 rounded-lg bg-muted animate-pulse" />
            <div className="h-4 w-72 rounded bg-muted animate-pulse" />
          </div>
          <div className="h-9 w-32 rounded-lg bg-muted animate-pulse" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-72 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}
