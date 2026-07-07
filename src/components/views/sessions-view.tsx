"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Smartphone,
  Plus,
  QrCode,
  RefreshCw,
  MoreVertical,
  Power,
  Battery,
  Clock,
  CheckCircle2,
  AlertTriangle,
  LogOut,
  Loader2,
  Signal,
  X,
  Cpu,
  Hash,
  MessageCircle,
  Eye,
  Send,
  type LucideIcon,
} from "lucide-react";
import QRCode from "qrcode";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { WhatsAppSession, SessionStatus } from "@/lib/types";

/* -------------------------------------------------------------------------- */
/*  Helpers & config                                                          */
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

function hashStr(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function initials(s: string) {
  const parts = s.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const AVATAR_GRADIENTS = [
  "from-emerald-500 to-teal-600",
  "from-teal-500 to-cyan-600",
  "from-lime-500 to-emerald-600",
  "from-amber-500 to-orange-600",
  "from-rose-500 to-pink-600",
  "from-violet-500 to-fuchsia-600",
  "from-fuchsia-500 to-pink-600",
  "from-emerald-600 to-green-700",
  "from-cyan-500 to-teal-600",
  "from-orange-500 to-rose-600",
];

interface StatusConfig {
  label: string;
  dot: string;
  text: string;
  bg: string;
  ring: string;
  pulse: boolean;
  icon: LucideIcon;
}

const STATUS_CONFIG: Record<SessionStatus, StatusConfig> = {
  connected: {
    label: "Connected",
    dot: "bg-emerald-500",
    text: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-500/10",
    ring: "ring-emerald-500/20",
    pulse: false,
    icon: CheckCircle2,
  },
  qr: {
    label: "Waiting for scan",
    dot: "bg-amber-500",
    text: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-500/10",
    ring: "ring-amber-500/20",
    pulse: true,
    icon: QrCode,
  },
  connecting: {
    label: "Connecting",
    dot: "bg-amber-500",
    text: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-500/10",
    ring: "ring-amber-500/20",
    pulse: true,
    icon: Loader2,
  },
  reconnecting: {
    label: "Reconnecting",
    dot: "bg-amber-500",
    text: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-500/10",
    ring: "ring-amber-500/20",
    pulse: true,
    icon: RefreshCw,
  },
  disconnected: {
    label: "Disconnected",
    dot: "bg-rose-500",
    text: "text-rose-600 dark:text-rose-400",
    bg: "bg-rose-500/10",
    ring: "ring-rose-500/20",
    pulse: false,
    icon: X,
  },
  auth_failure: {
    label: "Auth failed",
    dot: "bg-rose-500",
    text: "text-rose-600 dark:text-rose-400",
    bg: "bg-rose-500/10",
    ring: "ring-rose-500/20",
    pulse: false,
    icon: AlertTriangle,
  },
  logged_out: {
    label: "Logged out",
    dot: "bg-zinc-500",
    text: "text-zinc-600 dark:text-zinc-400",
    bg: "bg-zinc-500/10",
    ring: "ring-zinc-500/20",
    pulse: false,
    icon: LogOut,
  },
};

const PENDING_STATUSES: SessionStatus[] = ["qr", "connecting", "reconnecting"];
const ERROR_STATUSES: SessionStatus[] = ["disconnected", "auth_failure", "logged_out"];

/* -------------------------------------------------------------------------- */
/*  Hooks                                                                     */
/* -------------------------------------------------------------------------- */

function useQrCode(qrData?: string | null) {
  const [url, setUrl] = React.useState<string>("");
  React.useEffect(() => {
    let cancelled = false;
    if (!qrData) {
      setUrl("");
      return;
    }
    QRCode.toDataURL(qrData, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#064e3b", light: "#ffffff" },
    })
      .then((u) => {
        if (!cancelled) setUrl(u);
      })
      .catch(() => {
        if (!cancelled) setUrl("");
      });
    return () => {
      cancelled = true;
    };
  }, [qrData]);
  return url;
}

function useCountdown(durationSec: number, active: boolean, resetKey?: string) {
  const [remaining, setRemaining] = React.useState(durationSec);
  React.useEffect(() => {
    if (!active) return;
    setRemaining(durationSec);
    const interval = setInterval(() => {
      setRemaining((p) => (p <= 0 ? 0 : p - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [active, resetKey, durationSec]);
  return remaining;
}

/* -------------------------------------------------------------------------- */
/*  Small presentational components                                           */
/* -------------------------------------------------------------------------- */

function StatusPill({
  status,
  className,
}: {
  status: SessionStatus;
  className?: string;
}) {
  const c = STATUS_CONFIG[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1",
        c.bg,
        c.text,
        c.ring,
        className,
      )}
    >
      <span className="relative flex h-1.5 w-1.5">
        {c.pulse && (
          <span
            className={cn(
              "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
              c.dot,
            )}
          />
        )}
        <span className={cn("relative inline-flex rounded-full h-1.5 w-1.5", c.dot)} />
      </span>
      {c.label}
    </span>
  );
}

function HealthGauge({ value, total }: { value: number; total: number }) {
  const pct = total === 0 ? 0 : Math.round((value / total) * 100);
  const radius = 34;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (pct / 100) * circ;
  return (
    <div className="relative w-[88px] h-[88px] shrink-0">
      <svg className="w-[88px] h-[88px] -rotate-90" viewBox="0 0 88 88">
        <circle
          cx="44"
          cy="44"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          className="text-muted"
        />
        <motion.circle
          cx="44"
          cy="44"
          r={radius}
          fill="none"
          stroke="url(#gaugeGrad)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.9, ease: EASE }}
        />
        <defs>
          <linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#14b8a6" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-semibold tabular-nums leading-none">{pct}%</span>
        <span className="text-[9px] text-muted-foreground mt-0.5">healthy</span>
      </div>
    </div>
  );
}

function SessionAvatar({
  session,
  size = 44,
}: {
  session: WhatsAppSession;
  size?: number;
}) {
  const grad =
    AVATAR_GRADIENTS[hashStr(session.label || session.id) % AVATAR_GRADIENTS.length];
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <Avatar className="w-full h-full ring-2 ring-background shadow-sm">
        {session.avatarUrl ? (
          <AvatarImage src={session.avatarUrl} alt={session.label} />
        ) : null}
        <AvatarFallback
          className={cn("bg-gradient-to-br text-white font-semibold", grad)}
          style={{ fontSize: size * 0.36 }}
        >
          {initials(session.pushName || session.label)}
        </AvatarFallback>
      </Avatar>
      {session.status === "connected" && (
        <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-background" />
      )}
    </div>
  );
}

function StatTile({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  accent: "emerald" | "amber" | "rose";
}) {
  const colors: Record<string, string> = {
    emerald: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 ring-emerald-500/20",
    amber: "text-amber-600 dark:text-amber-400 bg-amber-500/10 ring-amber-500/20",
    rose: "text-rose-600 dark:text-rose-400 bg-rose-500/10 ring-rose-500/20",
  };
  return (
    <div className="rounded-xl border border-border p-3 bg-card/50">
      <div
        className={cn(
          "w-7 h-7 rounded-lg grid place-items-center ring-1 mb-2",
          colors[accent],
        )}
      >
        <Icon className="w-3.5 h-3.5" />
      </div>
      <div className="text-2xl font-semibold tabular-nums leading-none">{value}</div>
      <div className="text-xs text-muted-foreground mt-1">{label}</div>
    </div>
  );
}

function QrPhoneMockup({ session }: { session: WhatsAppSession }) {
  const qrUrl = useQrCode(session.qrData);
  return (
    <div className="relative mx-auto w-[200px]">
      <div className="rounded-[2rem] border-[8px] border-zinc-800 dark:border-zinc-700 bg-zinc-900 dark:bg-zinc-950 p-2.5 shadow-2xl">
        <div className="mx-auto mb-2.5 w-14 h-1 bg-zinc-700 dark:bg-zinc-600 rounded-full" />
        <div className="rounded-[1.4rem] bg-white dark:bg-zinc-900 overflow-hidden">
          <div className="h-8 bg-gradient-to-r from-emerald-600 to-teal-600 flex items-center justify-center gap-1.5">
            <Smartphone className="w-3 h-3 text-white/90" />
            <span className="text-white text-[10px] font-semibold tracking-wide">
              WhatsApp Web
            </span>
          </div>
          <div className="p-3.5 flex flex-col items-center gap-2">
            <div className="relative">
              <div className="w-36 h-36 rounded-lg bg-white grid place-items-center overflow-hidden">
                {qrUrl ? (
                  <img
                    src={qrUrl}
                    alt="WhatsApp QR code"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="w-full h-full bg-zinc-100 dark:bg-zinc-800" />
                )}
              </div>
              {qrUrl && (
                <div className="absolute inset-1.5 rounded-md ring-1 ring-emerald-500/30 pointer-events-none" />
              )}
              <div className="absolute -top-1 -left-1 w-3.5 h-3.5 border-t-2 border-l-2 border-emerald-500 rounded-tl-md" />
              <div className="absolute -top-1 -right-1 w-3.5 h-3.5 border-t-2 border-r-2 border-emerald-500 rounded-tr-md" />
              <div className="absolute -bottom-1 -left-1 w-3.5 h-3.5 border-b-2 border-l-2 border-emerald-500 rounded-bl-md" />
              <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 border-b-2 border-r-2 border-emerald-500 rounded-br-md" />
            </div>
            <p className="text-[9.5px] text-zinc-600 dark:text-zinc-300 text-center leading-tight font-medium">
              Open WhatsApp → Settings → Linked Devices → Scan
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border border-border p-2.5 bg-card/40">
      <div className="text-[10px] text-muted-foreground flex items-center gap-1">
        <Icon className="w-3 h-3" /> {label}
      </div>
      <div className="text-sm font-medium mt-0.5 truncate" title={value}>
        {value}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Session card + status-specific content                                    */
/* -------------------------------------------------------------------------- */

function ConnectedContent({
  session,
  busy,
  onDisconnect,
  onViewDetails,
  onSendTest,
}: {
  session: WhatsAppSession;
  busy: boolean;
  onDisconnect: () => void;
  onViewDetails: () => void;
  onSendTest: (s: WhatsAppSession) => void;
}) {
  return (
    <div className="flex flex-col gap-3 flex-1">
      <div className="flex items-center gap-3">
        <SessionAvatar session={session} />
        <div className="min-w-0">
          <div className="font-medium truncate">{session.pushName || session.label}</div>
          <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
            <Hash className="w-3 h-3" /> {session.phoneNumber || "—"}
          </div>
        </div>
      </div>

      {session.about && (
        <p className="text-xs italic text-muted-foreground line-clamp-2 px-3 py-2 rounded-lg bg-muted/50 border border-border">
          &ldquo;{session.about}&rdquo;
        </p>
      )}

      <div className="grid grid-cols-2 gap-2 mt-auto">
        <div className="rounded-lg border border-border p-2.5">
          <div className="text-[10px] text-muted-foreground flex items-center gap-1">
            <Cpu className="w-3 h-3" /> Platform
          </div>
          <div className="text-sm font-medium mt-0.5">{session.platform || "—"}</div>
        </div>
        <div className="rounded-lg border border-border p-2.5">
          <div className="text-[10px] text-muted-foreground flex items-center gap-1">
            <Battery className="w-3 h-3" /> Battery
          </div>
          <div className="text-sm font-medium mt-0.5 flex items-center gap-1.5">
            <span className="tabular-nums">{session.battery ?? "—"}%</span>
            {typeof session.battery === "number" && (
              <span className="h-1.5 flex-1 rounded-full overflow-hidden bg-muted">
                <span
                  className={cn(
                    "block h-full rounded-full transition-all",
                    session.battery > 50
                      ? "bg-emerald-500"
                      : session.battery > 20
                        ? "bg-amber-500"
                        : "bg-rose-500",
                  )}
                  style={{ width: `${session.battery}%` }}
                />
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 border-t border-border">
        <span className="flex items-center gap-1">
          <Clock className="w-3 h-3" /> Connected {timeAgo(session.connectedAt)}
        </span>
        <Badge
          variant="secondary"
          className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 gap-1"
        >
          <Signal className="w-3 h-3" /> Live
        </Badge>
      </div>

      <div className="flex gap-2">
        <Button variant="outline" size="sm" className="flex-1" onClick={onViewDetails}>
          <Eye className="w-3.5 h-3.5" /> Details
        </Button>
        <Button
          variant="default"
          size="sm"
          className="flex-1"
          onClick={() => onSendTest(session)}
        >
          <Send className="w-3.5 h-3.5" /> Test
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="flex-1 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 hover:text-rose-600"
          onClick={onDisconnect}
          disabled={busy}
        >
          <Power className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
}

function QrContent({
  session,
  busy,
  onRegenerate,
  onCancel,
}: {
  session: WhatsAppSession;
  busy: boolean;
  onRegenerate: () => void;
  onCancel: () => void;
}) {
  const remaining = useCountdown(60, true, session.qrData);
  const expired = remaining === 0;
  const c = STATUS_CONFIG[session.status];
  const Icon = c.icon;

  return (
    <div className="flex flex-col items-center gap-3 flex-1">
      <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/20">
        <span className="relative flex h-1.5 w-1.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
        </span>
        LIVE · Real WhatsApp QR
      </div>

      <QrPhoneMockup session={session} />

      <div className="text-center w-full">
        <div className={cn("inline-flex items-center gap-1.5 text-xs font-medium", c.text)}>
          <Icon
            className={cn(
              "w-3.5 h-3.5",
              (session.status === "connecting" || session.status === "reconnecting") &&
                "animate-spin",
            )}
          />
          {session.status === "qr" && "Waiting for scan…"}
          {session.status === "connecting" && "Establishing connection…"}
          {session.status === "reconnecting" && "Reconnecting…"}
        </div>
        <p className="text-[11px] text-muted-foreground mt-1">
          {expired ? "QR code expired" : `Code expires in ${remaining}s`}
        </p>
      </div>

      {expired ? (
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={onRegenerate}
          disabled={busy}
        >
          <RefreshCw className={cn("w-3.5 h-3.5", busy && "animate-spin")} /> Refresh QR
        </Button>
      ) : (
        <Button
          variant="ghost"
          size="sm"
          className="w-full text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
          onClick={onCancel}
          disabled={busy}
        >
          <X className="w-3.5 h-3.5" /> Cancel
        </Button>
      )}
    </div>
  );
}

function ErrorContent({
  session,
  busy,
  onReconnect,
}: {
  session: WhatsAppSession;
  busy: boolean;
  onReconnect: () => void;
}) {
  const c = STATUS_CONFIG[session.status];
  const Icon = c.icon;
  const message =
    session.status === "auth_failure"
      ? "Authentication failed. The session was logged out from WhatsApp. Please reconnect with a new QR code."
      : session.status === "logged_out"
        ? "This number was logged out of WhatsApp. Reconnect to resume automation."
        : "This session is not connected. Reconnect to start sending and receiving messages.";

  return (
    <div className="flex flex-col items-center text-center gap-3 flex-1 py-4">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.35, ease: EASE }}
        className={cn(
          "w-14 h-14 rounded-full grid place-items-center ring-1",
          c.bg,
          c.text,
          c.ring,
        )}
      >
        <Icon className="w-7 h-7" />
      </motion.div>
      <div>
        <p className="text-sm font-medium">{c.label}</p>
        <p className="text-xs text-muted-foreground mt-1 max-w-[240px]">{message}</p>
      </div>
      <Button
        size="sm"
        className="w-full mt-2"
        onClick={onReconnect}
        disabled={busy}
      >
        <RefreshCw className={cn("w-3.5 h-3.5", busy && "animate-spin")} /> Reconnect
      </Button>
    </div>
  );
}

function SessionCard({
  session,
  justConnected,
  busy,
  onDisconnect,
  onRegenerate,
  onViewDetails,
  onSendTest,
}: {
  session: WhatsAppSession;
  justConnected: boolean;
  busy: boolean;
  onDisconnect: () => void;
  onRegenerate: () => void;
  onViewDetails: () => void;
  onSendTest: (s: WhatsAppSession) => void;
}) {
  const isQr = PENDING_STATUSES.includes(session.status);
  const isConnected = session.status === "connected";
  const isError = ERROR_STATUSES.includes(session.status);

  return (
    <Card className="relative overflow-hidden p-5 gap-4 h-full flex flex-col hover:shadow-md transition-shadow">
      {/* Success overlay */}
      <AnimatePresence>
        {justConnected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0 z-20 bg-emerald-500/10 backdrop-blur-[2px] grid place-items-center"
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 18 }}
              className="flex flex-col items-center gap-2"
            >
              <div className="w-16 h-16 rounded-full bg-emerald-500 grid place-items-center shadow-lg shadow-emerald-500/40">
                <CheckCircle2 className="w-9 h-9 text-white" />
              </div>
              <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                Connected!
              </span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Card header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-semibold truncate">{session.label}</h3>
          <p className="text-xs text-muted-foreground mt-0.5 font-mono">
            ID: {session.id.slice(0, 8)}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <StatusPill status={session.status} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onViewDetails}>
                <Eye className="w-4 h-4 mr-2" /> View details
              </DropdownMenuItem>
              {isConnected && (
                <DropdownMenuItem
                  onClick={onDisconnect}
                  className="text-rose-600 dark:text-rose-400 focus:bg-rose-500/10"
                >
                  <Power className="w-4 h-4 mr-2" /> Disconnect
                </DropdownMenuItem>
              )}
              {isQr && (
                <DropdownMenuItem
                  onClick={onDisconnect}
                  className="text-rose-600 dark:text-rose-400 focus:bg-rose-500/10"
                >
                  <X className="w-4 h-4 mr-2" /> Cancel connection
                </DropdownMenuItem>
              )}
              {isError && (
                <DropdownMenuItem onClick={onRegenerate}>
                  <RefreshCw className="w-4 h-4 mr-2" /> Reconnect
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Status-specific content */}
      {isConnected && (
        <ConnectedContent
          session={session}
          busy={busy}
          onDisconnect={onDisconnect}
          onViewDetails={onViewDetails}
          onSendTest={onSendTest}
        />
      )}
      {isQr && (
        <QrContent
          session={session}
          busy={busy}
          onRegenerate={onRegenerate}
          onCancel={onDisconnect}
        />
      )}
      {isError && (
        <ErrorContent session={session} busy={busy} onReconnect={onRegenerate} />
      )}
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*  Skeleton & empty state                                                    */
/* -------------------------------------------------------------------------- */

function SessionsSkeleton() {
  return (
    <div className="h-full overflow-y-auto scroll-thin">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div className="space-y-2">
            <div className="h-8 w-56 rounded-lg bg-muted animate-pulse" />
            <div className="h-4 w-80 rounded bg-muted animate-pulse" />
          </div>
          <div className="h-9 w-40 rounded-md bg-muted animate-pulse" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 h-36 rounded-xl bg-muted animate-pulse" />
          <div className="h-36 rounded-xl bg-muted animate-pulse" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-80 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="h-full overflow-y-auto scroll-thin">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-balance">
              WhatsApp Sessions
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Connect and manage WhatsApp numbers powering your automation.
            </p>
          </div>
        </div>
        <Card className="p-10 sm:p-16 flex flex-col items-center text-center gap-5 relative overflow-hidden gradient-mesh">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 grid place-items-center shadow-xl shadow-emerald-500/20"
          >
            <Smartphone className="w-10 h-10 text-white" />
          </motion.div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-semibold">Connect your first WhatsApp number</h2>
            <p className="text-sm text-muted-foreground max-w-md">
              Link a WhatsApp account to start automating messages, broadcasts, and customer
              conversations through FlowWA.
            </p>
          </div>
          <Button size="lg" onClick={onCreate} className="mt-2">
            <Plus className="w-4 h-4" /> Connect WhatsApp
          </Button>
        </Card>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Dialogs                                                                   */
/* -------------------------------------------------------------------------- */

function CreateSessionDialog({
  open,
  onOpenChange,
  label,
  onLabelChange,
  onCreate,
  creating,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  label: string;
  onLabelChange: (s: string) => void;
  onCreate: () => void;
  creating: boolean;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!creating) onOpenChange(o);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 grid place-items-center">
              <Smartphone className="w-4 h-4" />
            </span>
            Connect WhatsApp
          </DialogTitle>
          <DialogDescription>
            Give your session a label to identify it later. You&rsquo;ll scan a QR code with
            your WhatsApp to link the device.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="session-label">Session label</Label>
          <Input
            id="session-label"
            placeholder="e.g. Sales line, Support, Marketing"
            value={label}
            onChange={(e) => onLabelChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !creating) onCreate();
            }}
            autoFocus
            maxLength={60}
          />
          <p className="text-xs text-muted-foreground">
            This name appears in your dashboard and message routing rules.
          </p>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={creating}
          >
            Cancel
          </Button>
          <Button onClick={onCreate} disabled={creating}>
            {creating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Creating…
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" /> Create &amp; show QR
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DetailsDialog({
  session,
  onOpenChange,
}: {
  session: WhatsAppSession | null;
  onOpenChange: (o: boolean) => void;
}) {
  return (
    <Dialog open={!!session} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Session details</DialogTitle>
          <DialogDescription>
            Technical information for this WhatsApp session.
          </DialogDescription>
        </DialogHeader>
        {session && (
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border">
              <SessionAvatar session={session} size={48} />
              <div className="min-w-0 flex-1">
                <div className="font-medium truncate">
                  {session.pushName || session.label}
                </div>
                <div className="text-xs text-muted-foreground">
                  {session.phoneNumber || "No phone number"}
                </div>
              </div>
              <StatusPill status={session.status} />
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <DetailRow icon={Hash} label="Session ID" value={session.id} />
              <DetailRow
                icon={Cpu}
                label="Platform"
                value={session.platform || "—"}
              />
              <DetailRow
                icon={Battery}
                label="Battery"
                value={session.battery != null ? `${session.battery}%` : "—"}
              />
              <DetailRow
                icon={Clock}
                label="Connected"
                value={timeAgo(session.connectedAt)}
              />
              <DetailRow
                icon={Clock}
                label="Last seen"
                value={timeAgo(session.lastSeen)}
              />
              <DetailRow
                icon={Signal}
                label="Status"
                value={STATUS_CONFIG[session.status].label}
              />
            </div>
            {session.about && (
              <div className="p-3 rounded-lg bg-muted/50 border border-border">
                <div className="text-[10px] text-muted-foreground mb-1 flex items-center gap-1">
                  <MessageCircle className="w-3 h-3" /> About
                </div>
                <p className="text-sm italic">&ldquo;{session.about}&rdquo;</p>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/*  Main view                                                                 */
/* -------------------------------------------------------------------------- */

export function SessionsView() {
  const [sessions, setSessions] = React.useState<WhatsAppSession[] | null>(null);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [creating, setCreating] = React.useState(false);
  const [label, setLabel] = React.useState("");
  const [detailsId, setDetailsId] = React.useState<string | null>(null);
  const [justConnected, setJustConnected] = React.useState<Set<string>>(new Set());
  const [busy, setBusy] = React.useState<Set<string>>(new Set());
  const [testSession, setTestSession] = React.useState<WhatsAppSession | null>(null);
  const [testPhone, setTestPhone] = React.useState("");
  const [testMsg, setTestMsg] = React.useState("");
  const [sending, setSending] = React.useState(false);

  const fetchSessions = React.useCallback(async () => {
    try {
      const res = await fetch("/api/sessions");
      if (!res.ok) throw new Error("fetch failed");
      const data = (await res.json()) as WhatsAppSession[];
      setSessions(data);
    } catch {
      toast.error("Failed to load sessions");
      setSessions([]);
    }
  }, []);

  // Initial load
  React.useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  // Poll pending sessions for status changes.
  // IMPORTANT: depend only on the stable list of pending IDs (joined string),
  // NOT on the full `sessions` array — otherwise every status update re-runs
  // the effect, recreates the interval, and fires tick() again → polling storm.
  const pendingIds = React.useMemo(
    () =>
      (sessions ?? [])
        .filter((s) => PENDING_STATUSES.includes(s.status))
        .map((s) => s.id)
        .join(","),
    [sessions],
  );

  React.useEffect(() => {
    if (!pendingIds) return;
    const ids = pendingIds.split(",").filter(Boolean);
    if (ids.length === 0) return;

    let cancelled = false;

    async function tick() {
      const results = await Promise.all(
        ids.map((id) =>
          fetch(`/api/sessions/${id}`)
            .then((r) => r.json())
            .then((data: WhatsAppSession) => ({ id, data }))
            .catch(() => null),
        ),
      );
      if (cancelled) return;

      const updates = new Map<string, WhatsAppSession>();
      for (const r of results) {
        if (!r) continue;
        updates.set(r.id, r.data);
      }
      if (updates.size === 0) return;

      const newlyConnected: string[] = [];
      setSessions((prev) =>
        prev
          ? prev.map((s) => {
              const u = updates.get(s.id);
              if (!u) return s;
              const wasPending = PENDING_STATUSES.includes(s.status);
              if (wasPending && u.status === "connected") {
                newlyConnected.push(s.id);
              }
              return { ...s, ...u };
            })
          : prev,
      );

      if (newlyConnected.length > 0) {
        setJustConnected((prev) => {
          const next = new Set(prev);
          newlyConnected.forEach((id) => next.add(id));
          return next;
        });
        newlyConnected.forEach((id) => {
          const u = updates.get(id);
          toast.success(`${u?.label || "Session"} connected`, {
            description: "WhatsApp session is live and ready.",
          });
        });
        // Clear success overlay after animation
        setTimeout(() => {
          setJustConnected((prev) => {
            const next = new Set(prev);
            newlyConnected.forEach((id) => next.delete(id));
            return next;
          });
        }, 2600);
        // Re-fetch full list for consistency
        fetchSessions();
      }
    }

    tick();
    const interval = setInterval(tick, 2500);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [pendingIds, fetchSessions]);

  // Create a new session (optimistic add)
  async function handleCreate() {
    const trimmed = label.trim() || "WhatsApp Session";
    setCreating(true);
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: trimmed }),
      });
      if (!res.ok) throw new Error("create failed");
      const created = (await res.json()) as WhatsAppSession;
      setSessions((prev) => (prev ? [created, ...prev] : [created]));
      toast.success("Session created", {
        description: "Scan the QR code with your WhatsApp to connect.",
      });
      setCreateOpen(false);
      setLabel("");
    } catch {
      toast.error("Failed to create session");
    } finally {
      setCreating(false);
    }
  }

  // Disconnect a session
  async function handleDisconnect(id: string) {
    setBusy((prev) => new Set(prev).add(id));
    try {
      const res = await fetch(`/api/sessions/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "disconnect" }),
      });
      if (!res.ok) throw new Error();
      setSessions((prev) =>
        prev
          ? prev.map((s) =>
              s.id === id
                ? {
                    ...s,
                    status: "disconnected",
                    qrData: undefined,
                    connectedAt: undefined,
                    phoneNumber: undefined,
                    pushName: undefined,
                    about: undefined,
                    battery: undefined,
                    platform: undefined,
                  }
                : s,
            )
          : prev,
      );
      const s = sessions?.find((x) => x.id === id);
      toast.success(`${s?.label || "Session"} disconnected`);
    } catch {
      toast.error("Failed to disconnect session");
    } finally {
      setBusy((prev) => {
        const n = new Set(prev);
        n.delete(id);
        return n;
      });
    }
  }

  // Regenerate QR / reconnect
  async function handleRegenerate(id: string) {
    setBusy((prev) => new Set(prev).add(id));
    try {
      const res = await fetch(`/api/sessions/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "regenerate" }),
      });
      if (!res.ok) throw new Error();
      const { qrData } = (await res.json()) as { qrData: string };
      setSessions((prev) =>
        prev
          ? prev.map((s) => (s.id === id ? { ...s, status: "qr", qrData } : s))
          : prev,
      );
      toast.info("QR code regenerated", {
        description: "Scan the new code with WhatsApp to connect.",
      });
    } catch {
      toast.error("Failed to regenerate QR code");
    } finally {
      setBusy((prev) => {
        const n = new Set(prev);
        n.delete(id);
        return n;
      });
    }
  }

  function handleSendTest(s: WhatsAppSession) {
    setTestSession(s);
    // Pre-fill with the connected number's own phone (minus +) so user can
    // test by sending to themselves.
    setTestPhone(s.phoneNumber ? s.phoneNumber.replace(/[^\d]/g, "") : "");
    setTestMsg("✅ FlowWA test message — your WhatsApp connection is working!");
  }

  async function doSendTest() {
    if (!testSession || !testPhone.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/wa/send-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: testSession.id,
          to: testPhone.trim(),
          message: testMsg.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Send failed");
      toast.success("Test message sent!", {
        description: `Delivered to ${testPhone.trim()}`,
      });
      setTestSession(null);
    } catch (e: any) {
      toast.error("Failed to send test message", {
        description: e?.message || "Make sure the session is connected.",
      });
    } finally {
      setSending(false);
    }
  }

  // Derived stats
  const total = sessions?.length ?? 0;
  const connectedCount =
    sessions?.filter((s) => s.status === "connected").length ?? 0;
  const pendingCount =
    sessions?.filter((s) => PENDING_STATUSES.includes(s.status)).length ?? 0;
  const errorCount =
    sessions?.filter((s) => ERROR_STATUSES.includes(s.status)).length ?? 0;

  const detailSession = sessions?.find((s) => s.id === detailsId) ?? null;

  if (sessions === null) return <SessionsSkeleton />;
  if (sessions.length === 0)
    return (
      <>
        <EmptyState onCreate={() => setCreateOpen(true)} />
        <CreateSessionDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          label={label}
          onLabelChange={setLabel}
          onCreate={handleCreate}
          creating={creating}
        />
      </>
    );

  return (
    <div className="h-full overflow-y-auto scroll-thin">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-balance">
              WhatsApp Sessions
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Connect and manage WhatsApp numbers powering your automation.
            </p>
          </div>
          <Button onClick={() => setCreateOpen(true)} className="shrink-0">
            <Plus className="w-4 h-4" /> Connect WhatsApp
          </Button>
        </div>

        {/* Health summary */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2 p-5 sm:p-6 relative overflow-hidden">
            <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-emerald-500/5 blur-3xl pointer-events-none" />
            <div className="flex items-center justify-between mb-4 relative">
              <div>
                <h3 className="font-semibold">Session overview</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Real-time status across all connected numbers
                </p>
              </div>
              <Badge variant="secondary" className="gap-1.5">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                </span>
                Live
              </Badge>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 relative">
              <StatTile icon={Smartphone} label="Total" value={total} accent="emerald" />
              <StatTile
                icon={CheckCircle2}
                label="Connected"
                value={connectedCount}
                accent="emerald"
              />
              <StatTile
                icon={Loader2}
                label="Connecting"
                value={pendingCount}
                accent="amber"
              />
              <StatTile
                icon={AlertTriangle}
                label="Issues"
                value={errorCount}
                accent="rose"
              />
            </div>
          </Card>

          <Card className="p-5 sm:p-6 flex items-center gap-5">
            <HealthGauge value={connectedCount} total={total} />
            <div className="min-w-0">
              <h3 className="font-semibold">Session health</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {connectedCount} of {total} live
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {connectedCount > 0 && (
                  <Badge
                    variant="secondary"
                    className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 gap-1 text-[10px]"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    {connectedCount} live
                  </Badge>
                )}
                {pendingCount > 0 && (
                  <Badge
                    variant="secondary"
                    className="bg-amber-500/10 text-amber-600 dark:text-amber-400 gap-1 text-[10px]"
                  >
                    <Loader2 className="w-3 h-3" />
                    {pendingCount} pending
                  </Badge>
                )}
                {errorCount > 0 && (
                  <Badge
                    variant="secondary"
                    className="bg-rose-500/10 text-rose-600 dark:text-rose-400 gap-1 text-[10px]"
                  >
                    <AlertTriangle className="w-3 h-3" />
                    {errorCount} down
                  </Badge>
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* Session grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          <AnimatePresence mode="popLayout">
            {sessions.map((s) => (
              <motion.div
                key={s.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3, ease: EASE }}
              >
                <SessionCard
                  session={s}
                  justConnected={justConnected.has(s.id)}
                  busy={busy.has(s.id)}
                  onDisconnect={() => handleDisconnect(s.id)}
                  onRegenerate={() => handleRegenerate(s.id)}
                  onViewDetails={() => setDetailsId(s.id)}
                  onSendTest={handleSendTest}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Create dialog */}
      <CreateSessionDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        label={label}
        onLabelChange={setLabel}
        onCreate={handleCreate}
        creating={creating}
      />

      {/* Details dialog */}
      <DetailsDialog
        session={detailSession}
        onOpenChange={(o) => !o && setDetailsId(null)}
      />

      {/* Send test message dialog */}
      <Dialog open={!!testSession} onOpenChange={(o) => !o && setTestSession(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Send className="w-4 h-4 text-primary" />
              Send test message
            </DialogTitle>
            <DialogDescription>
              Send a real WhatsApp message from{" "}
              <span className="font-medium text-foreground">
                {testSession?.label}
              </span>{" "}
              ({testSession?.phoneNumber}) to verify the connection works.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <div className="space-y-1.5">
              <Label htmlFor="test-phone" className="text-xs font-medium">
                Recipient number (with country code)
              </Label>
              <Input
                id="test-phone"
                placeholder="e.g. 919876543210"
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value.replace(/[^\d]/g, ""))}
                className="font-mono"
                inputMode="numeric"
              />
              <p className="text-[11px] text-muted-foreground">
                Tip: use your own number to test. No + or spaces needed.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="test-msg" className="text-xs font-medium">
                Message
              </Label>
              <Textarea
                id="test-msg"
                rows={3}
                value={testMsg}
                onChange={(e) => setTestMsg(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTestSession(null)} disabled={sending}>
              Cancel
            </Button>
            <Button
              onClick={doSendTest}
              disabled={sending || !testPhone.trim()}
            >
              {sending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> Sending…
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-1.5" /> Send message
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
