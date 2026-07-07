"use client";

import * as React from "react";
import {
  Ticket as TicketIcon,
  Plus,
  Search,
  Filter,
  GripVertical,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowUpCircle,
  Inbox,
  User,
  Mail,
  Phone,
  Tag,
  MessageSquarePlus,
  History,
  Loader2,
  Hash,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  closestCorners,
  type DragEndEvent,
  type DragStartEvent,
  type DragOverEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useApp } from "@/lib/store";
import { toast } from "sonner";
import type { Ticket } from "@/lib/types";

/* ============================================================ *
 * Constants
 * ============================================================ */

type TicketStatus = Ticket["status"];
type TicketPriority = Ticket["priority"];

interface ColumnMeta {
  key: TicketStatus;
  label: string;
  accent: string; // top accent bar bg
  dot: string; // header dot color
  ring: string; // count badge ring
  icon: typeof Inbox;
}

const COLUMNS: ColumnMeta[] = [
  { key: "open", label: "Open", accent: "bg-emerald-500", dot: "bg-emerald-500", ring: "ring-emerald-500/20 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10", icon: Inbox },
  { key: "pending", label: "Pending", accent: "bg-amber-500", dot: "bg-amber-500", ring: "ring-amber-500/20 text-amber-600 dark:text-amber-400 bg-amber-500/10", icon: Clock },
  { key: "resolved", label: "Resolved", accent: "bg-teal-500", dot: "bg-teal-500", ring: "ring-teal-500/20 text-teal-600 dark:text-teal-400 bg-teal-500/10", icon: CheckCircle2 },
  { key: "closed", label: "Closed", accent: "bg-zinc-500", dot: "bg-zinc-500", ring: "ring-zinc-500/20 text-zinc-600 dark:text-zinc-300 bg-zinc-500/10", icon: XCircle },
  { key: "escalated", label: "Escalated", accent: "bg-rose-500", dot: "bg-rose-500", ring: "ring-rose-500/20 text-rose-600 dark:text-rose-400 bg-rose-500/10", icon: ArrowUpCircle },
];

const PRIORITY_META: Record<TicketPriority, { label: string; badge: string; dot: string }> = {
  urgent: { label: "Urgent", badge: "bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-1 ring-rose-500/20", dot: "bg-rose-500" },
  high: { label: "High", badge: "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/20", dot: "bg-amber-500" },
  normal: { label: "Normal", badge: "bg-teal-500/10 text-teal-600 dark:text-teal-400 ring-1 ring-teal-500/20", dot: "bg-teal-500" },
  low: { label: "Low", badge: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-300 ring-1 ring-zinc-500/20", dot: "bg-zinc-500" },
};

const STATUS_BADGE: Record<TicketStatus, { label: string; className: string }> = {
  open: { label: "Open", className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/20" },
  pending: { label: "Pending", className: "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/20" },
  resolved: { label: "Resolved", className: "bg-teal-500/10 text-teal-600 dark:text-teal-400 ring-1 ring-teal-500/20" },
  closed: { label: "Closed", className: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-300 ring-1 ring-zinc-500/20" },
  escalated: { label: "Escalated", className: "bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-1 ring-rose-500/20" },
};

const CATEGORIES = [
  { value: "billing", label: "Billing" },
  { value: "delivery", label: "Delivery" },
  { value: "technical", label: "Technical" },
  { value: "product", label: "Product" },
  { value: "account", label: "Account" },
  { value: "sales", label: "Sales" },
  { value: "general", label: "General" },
] as const;

const CATEGORY_LABEL: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.value, c.label])
);

const PRIORITY_FILTERS: { value: TicketPriority | "all"; label: string }[] = [
  { value: "all", label: "All priorities" },
  { value: "urgent", label: "Urgent" },
  { value: "high", label: "High" },
  { value: "normal", label: "Normal" },
  { value: "low", label: "Low" },
];

/* ============================================================ *
 * Helpers
 * ============================================================ */

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h << 5) - h + s.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

function avatarGradient(name: string): string {
  const hue = hashString(name || "?") % 360;
  return `linear-gradient(135deg, hsl(${hue} 65% 50%), hsl(${(hue + 40) % 360} 60% 42%))`;
}

function initials(name: string): string {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function timeAgo(iso?: string | null): string {
  if (!iso) return "—";
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 0) return "just now";
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/* ============================================================ *
 * Local notes + history (server persists but doesn't return them;
 * we keep an in-memory mirror so the UI is fully functional).
 * ============================================================ */

interface NoteEntry {
  at: string;
  text: string;
  by: string;
}

interface HistoryEntry {
  at: string;
  action: string;
  by: string;
}

function decodeHistoryAction(action: string): { label: string; icon: typeof History } {
  if (action === "created") return { label: "Ticket created", icon: TicketIcon };
  if (action.startsWith("status→")) {
    const s = action.slice(7) as TicketStatus;
    return { label: `Status changed to ${STATUS_BADGE[s]?.label ?? s}`, icon: History };
  }
  if (action.startsWith("priority→")) {
    const p = action.slice(9) as TicketPriority;
    return { label: `Priority set to ${PRIORITY_META[p]?.label ?? p}`, icon: History };
  }
  if (action === "note") return { label: "Internal note added", icon: MessageSquarePlus };
  return { label: action, icon: History };
}

/* ============================================================ *
 * Sub-components
 * ============================================================ */

function StatCard({
  icon: Icon,
  label,
  value,
  accent,
  delay = 0,
}: {
  icon: typeof Inbox;
  label: string;
  value: number | string;
  accent: { bg: string; text: string; ring: string };
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    >
      <Card className="p-4 sm:p-5 hover:shadow-md transition-shadow relative overflow-hidden group">
        <div
          className={cn(
            "absolute -top-8 -right-8 w-24 h-24 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity",
            accent.bg
          )}
        />
        <div className="flex items-start justify-between gap-3 relative">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium truncate">
              {label}
            </p>
            <p className="text-2xl font-semibold tracking-tight mt-1 tabular-nums">{value}</p>
          </div>
          <div
            className={cn(
              "w-9 h-9 rounded-lg grid place-items-center ring-1 shrink-0",
              accent.bg,
              accent.text,
              accent.ring
            )}
          >
            <Icon className="w-[18px] h-[18px]" />
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

/* ----------- Draggable ticket card ----------- */

function TicketCardContent({ ticket }: { ticket: Ticket }) {
  const p = PRIORITY_META[ticket.priority];
  return (
    <>
      {/* Priority stripe */}
      <div className={cn("absolute left-0 top-0 bottom-0 w-1 rounded-l-xl", p.dot)} />

      <div className="pl-2">
        {/* Header row: ticketNo + drag handle */}
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="font-mono text-[11px] text-muted-foreground tracking-tight">
            {ticket.ticketNo}
          </span>
          <span
            className="text-muted-foreground/50 group-hover:text-muted-foreground transition-colors touch-none"
            aria-hidden
          >
            <GripVertical className="w-3.5 h-3.5" />
          </span>
        </div>

        {/* Subject */}
        <p className="text-sm font-medium leading-snug line-clamp-2 mb-2">
          {ticket.subject}
        </p>

        {/* Badges */}
        <div className="flex items-center flex-wrap gap-1.5 mb-2.5">
          <span
            className={cn(
              "inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium ring-1",
              p.badge
            )}
          >
            <span className={cn("w-1.5 h-1.5 rounded-full", p.dot)} />
            {p.label}
          </span>
          <Badge variant="outline" className="text-[10px] py-0 px-1.5 h-5 font-medium capitalize">
            <Tag className="w-2.5 h-2.5 mr-1 text-muted-foreground" />
            {CATEGORY_LABEL[ticket.category] ?? ticket.category}
          </Badge>
        </div>

        {/* Footer row: contact + agent + time */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {ticket.assignedAgent ? (
              <Avatar className="w-5 h-5 ring-1 ring-border shrink-0">
                <AvatarFallback
                  className="text-[9px] font-semibold text-white"
                  style={{ background: avatarGradient(ticket.assignedAgent) }}
                >
                  {initials(ticket.assignedAgent)}
                </AvatarFallback>
              </Avatar>
            ) : (
              <div className="w-5 h-5 rounded-full bg-muted grid place-items-center shrink-0">
                <User className="w-2.5 h-2.5 text-muted-foreground" />
              </div>
            )}
            <span className="text-[11px] text-muted-foreground truncate max-w-[80px]">
              {ticket.contactName || ticket.assignedAgent || "Unassigned"}
            </span>
          </div>
          <span className="text-[10px] text-muted-foreground/80 tabular-nums shrink-0">
            {timeAgo(ticket.updatedAt)}
          </span>
        </div>
      </div>
    </>
  );
}

function TicketCard({
  ticket,
  onOpen,
  isOverlay,
}: {
  ticket: Ticket;
  onOpen: (t: Ticket) => void;
  isOverlay?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: ticket.id,
    data: { type: "ticket", status: ticket.status },
  });

  const style: React.CSSProperties = {
    transform: transform ? CSS.Translate.toString(transform) : undefined,
  };

  const handleClick = (e: React.MouseEvent) => {
    // dnd-kit suppresses click after a drag, but guard anyway
    if (isDragging) return;
    e.stopPropagation();
    onOpen(ticket);
  };

  if (isOverlay) {
    // Pure visual representation for DragOverlay (no dnd hooks)
    return (
      <div
        className={cn(
          "group relative rounded-xl border bg-card p-3 cursor-grabbing select-none shadow-xl ring-2 ring-primary/40"
        )}
      >
        <TicketCardContent ticket={ticket} />
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={handleClick}
      className={cn(
        "group relative rounded-xl border bg-card p-3 cursor-grab active:cursor-grabbing select-none transition-shadow",
        "hover:shadow-md hover:border-primary/40 hover:-translate-y-0.5",
        isDragging && "opacity-40"
      )}
    >
      <TicketCardContent ticket={ticket} />
    </div>
  );
}

/* ----------- Droppable column ----------- */

function Column({
  meta,
  tickets,
  onOpen,
  isOver,
}: {
  meta: ColumnMeta;
  tickets: Ticket[];
  onOpen: (t: Ticket) => void;
  isOver: boolean;
}) {
  const { setNodeRef } = useDroppable({ id: meta.key, data: { type: "column" } });
  const Icon = meta.icon;
  return (
    <div className="flex flex-col min-w-[280px] w-[280px] sm:min-w-[300px] sm:w-[300px] shrink-0">
      {/* Accent bar */}
      <div className={cn("h-1 rounded-full mb-2", meta.accent)} />

      {/* Header */}
      <div className="flex items-center justify-between px-1 mb-3">
        <div className="flex items-center gap-2">
          <span className={cn("w-2 h-2 rounded-full", meta.dot)} />
          <h3 className="text-sm font-semibold tracking-tight">{meta.label}</h3>
          <Icon className="w-3.5 h-3.5 text-muted-foreground" />
        </div>
        <span
          className={cn(
            "inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-md text-[11px] font-semibold tabular-nums ring-1",
            meta.ring
          )}
        >
          {tickets.length}
        </span>
      </div>

      {/* Body */}
      <div
        ref={setNodeRef}
        className={cn(
          "flex-1 rounded-xl border border-dashed border-border/60 bg-muted/20 p-2 transition-colors min-h-[200px]",
          isOver && "border-primary/50 bg-primary/5"
        )}
      >
        <div className="max-h-[60vh] overflow-y-auto scroll-thin pr-0.5 flex flex-col gap-2">
          <AnimatePresence mode="popLayout">
            {tickets.map((t) => (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              >
                <TicketCard ticket={t} onOpen={onOpen} />
              </motion.div>
            ))}
          </AnimatePresence>
          {tickets.length === 0 && (
            <div className="flex flex-col items-center justify-center text-center py-10 px-3">
              <Inbox className="w-7 h-7 text-muted-foreground/30 mb-2" />
              <p className="text-xs text-muted-foreground/70">No tickets</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ----------- New ticket dialog ----------- */

interface NewTicketForm {
  subject: string;
  category: string;
  priority: TicketPriority;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  description: string;
}

function NewTicketDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onCreated: (t: Ticket) => void;
}) {
  const [form, setForm] = React.useState<NewTicketForm>({
    subject: "",
    category: "general",
    priority: "normal",
    contactName: "",
    contactEmail: "",
    contactPhone: "",
    description: "",
  });
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setForm({
      subject: "",
      category: "general",
      priority: "normal",
      contactName: "",
      contactEmail: "",
      contactPhone: "",
      description: "",
    });
  }, [open]);

  const valid = form.subject.trim().length >= 3 && form.contactName.trim().length >= 1;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: form.subject.trim(),
          category: form.category,
          priority: form.priority,
          contactName: form.contactName.trim(),
          contactEmail: form.contactEmail.trim() || undefined,
          contactPhone: form.contactPhone.trim() || undefined,
          description: form.description.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error("Failed to create ticket");
      const created: Ticket = await res.json();
      toast.success("Ticket created", {
        description: `${created.ticketNo} — ${created.subject}`,
      });
      onCreated(created);
      onOpenChange(false);
    } catch (err) {
      toast.error("Could not create ticket", {
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px] max-h-[92vh] overflow-y-auto scroll-thin">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TicketIcon className="w-4 h-4 text-primary" />
            New support ticket
          </DialogTitle>
          <DialogDescription>
            Create a new ticket. It will appear in the <strong>Open</strong> column.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4 pt-2">
          {/* Subject */}
          <div className="space-y-1.5">
            <Label htmlFor="t-subject">
              Subject <span className="text-rose-500">*</span>
            </Label>
            <Input
              id="t-subject"
              placeholder="Brief description of the issue"
              value={form.subject}
              onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
              maxLength={120}
              autoFocus
            />
          </div>

          {/* Category + Priority row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="t-category">Category</Label>
              <Select
                value={form.category}
                onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}
              >
                <SelectTrigger id="t-category" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <RadioGroup
                value={form.priority}
                onValueChange={(v) => setForm((f) => ({ ...f, priority: v as TicketPriority }))}
                className="grid grid-cols-4 gap-1.5 pt-1"
              >
                {(["low", "normal", "high", "urgent"] as const).map((p) => (
                  <Label
                    key={p}
                    htmlFor={`p-${p}`}
                    className={cn(
                      "flex flex-col items-center justify-center gap-1 rounded-lg border py-1.5 cursor-pointer text-[11px] font-medium transition-colors",
                      form.priority === p
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border hover:bg-muted"
                    )}
                  >
                    <RadioGroupItem id={`p-${p}`} value={p} className="sr-only" />
                    <span className={cn("w-2 h-2 rounded-full", PRIORITY_META[p].dot)} />
                    {PRIORITY_META[p].label}
                  </Label>
                ))}
              </RadioGroup>
            </div>
          </div>

          {/* Contact info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="t-name">
                Contact name <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="t-name"
                placeholder="Jane Doe"
                value={form.contactName}
                onChange={(e) => setForm((f) => ({ ...f, contactName: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-email">Email</Label>
              <Input
                id="t-email"
                type="email"
                placeholder="jane@example.com"
                value={form.contactEmail}
                onChange={(e) => setForm((f) => ({ ...f, contactEmail: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-phone">Phone</Label>
              <Input
                id="t-phone"
                placeholder="+91 98765 43210"
                value={form.contactPhone}
                onChange={(e) => setForm((f) => ({ ...f, contactPhone: e.target.value }))}
              />
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="t-desc">Description</Label>
            <Textarea
              id="t-desc"
              placeholder="Provide any additional context, steps to reproduce, order IDs, etc."
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={4}
              maxLength={2000}
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!valid || submitting}>
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> Creating…
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-1.5" /> Create ticket
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ----------- Ticket detail sheet ----------- */

function TicketDetailSheet({
  ticket,
  open,
  onOpenChange,
  onStatusChange,
  onPriorityChange,
  notes,
  history,
  onAddNote,
  busy,
}: {
  ticket: Ticket | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onStatusChange: (status: TicketStatus) => void;
  onPriorityChange: (priority: TicketPriority) => void;
  notes: NoteEntry[];
  history: HistoryEntry[];
  onAddNote: (text: string) => void;
  busy: boolean;
}) {
  const [noteText, setNoteText] = React.useState("");
  const [addingNote, setAddingNote] = React.useState(false);

  React.useEffect(() => {
    if (!open) {
      setNoteText("");
      setAddingNote(false);
    }
  }, [open]);

  if (!ticket) return null;

  const sb = STATUS_BADGE[ticket.status];
  const pm = PRIORITY_META[ticket.priority];

  async function handleAddNote() {
    const text = noteText.trim();
    if (!text || addingNote) return;
    setAddingNote(true);
    try {
      onAddNote(text);
      setNoteText("");
      toast.success("Note added");
    } finally {
      setAddingNote(false);
    }
  }

  // Build timeline: createdAt → history entries → closedAt
  const timeline: { at: string; label: string; icon: typeof History }[] = [
    { at: ticket.createdAt, label: "Ticket created", icon: TicketIcon },
    ...history
      .filter((h) => h.action !== "created")
      .map((h) => ({ at: h.at, ...decodeHistoryAction(h.action) })),
  ];
  if (ticket.closedAt) {
    timeline.push({ at: ticket.closedAt, label: "Ticket closed", icon: XCircle });
  }
  // Sort by date asc
  timeline.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-[520px] p-0 flex flex-col overflow-hidden"
      >
        {/* Header */}
        <SheetHeader className="px-5 pt-5 pb-3 border-b border-border space-y-2">
          <div className="flex items-center gap-2">
            <Hash className="w-3.5 h-3.5 text-muted-foreground" />
            <SheetDescription className="font-mono text-xs m-0 tracking-tight">
              {ticket.ticketNo}
            </SheetDescription>
            <span
              className={cn(
                "ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium",
                sb.className
              )}
            >
              <span className={cn("w-1.5 h-1.5 rounded-full", pm.dot)} />
              {sb.label}
            </span>
          </div>
          <SheetTitle className="text-lg leading-snug text-balance">
            {ticket.subject}
          </SheetTitle>
          <div className="flex items-center flex-wrap gap-1.5 pt-1">
            <Badge variant="outline" className="text-[11px] py-0 px-1.5 h-5 font-medium">
              <Tag className="w-2.5 h-2.5 mr-1 text-muted-foreground" />
              {CATEGORY_LABEL[ticket.category] ?? ticket.category}
            </Badge>
            <span
              className={cn(
                "inline-flex items-center gap-1 px-1.5 h-5 rounded-md text-[11px] font-medium",
                pm.badge
              )}
            >
              <span className={cn("w-1.5 h-1.5 rounded-full", pm.dot)} />
              {pm.label} priority
            </span>
          </div>
        </SheetHeader>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto scroll-thin px-5 py-4 space-y-5">
          {/* Quick actions */}
          <div className="grid grid-cols-3 gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={busy || ticket.status === "resolved"}
              onClick={() => onStatusChange("resolved")}
              className="h-9 border-teal-500/30 text-teal-600 dark:text-teal-400 hover:bg-teal-500/10"
            >
              <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Resolve
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy || ticket.status === "closed"}
              onClick={() => onStatusChange("closed")}
              className="h-9"
            >
              <XCircle className="w-3.5 h-3.5 mr-1.5" /> Close
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy || ticket.status === "escalated"}
              onClick={() => onStatusChange("escalated")}
              className="h-9 border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
            >
              <ArrowUpCircle className="w-3.5 h-3.5 mr-1.5" /> Escalate
            </Button>
          </div>

          {/* Inline status / priority editors */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Status
              </Label>
              <Select
                value={ticket.status}
                onValueChange={(v) => onStatusChange(v as TicketStatus)}
                disabled={busy}
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {COLUMNS.map((c) => (
                    <SelectItem key={c.key} value={c.key}>
                      <span className="inline-flex items-center gap-2">
                        <span className={cn("w-1.5 h-1.5 rounded-full", c.dot)} />
                        {c.label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Priority
              </Label>
              <Select
                value={ticket.priority}
                onValueChange={(v) => onPriorityChange(v as TicketPriority)}
                disabled={busy}
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(["low", "normal", "high", "urgent"] as const).map((p) => (
                    <SelectItem key={p} value={p}>
                      <span className="inline-flex items-center gap-2">
                        <span className={cn("w-1.5 h-1.5 rounded-full", PRIORITY_META[p].dot)} />
                        {PRIORITY_META[p].label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Assigned agent */}
          <div className="rounded-xl border bg-muted/30 p-3">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2">
              Assigned agent
            </p>
            {ticket.assignedAgent ? (
              <div className="flex items-center gap-2">
                <Avatar className="w-8 h-8 ring-1 ring-border">
                  <AvatarFallback
                    className="text-xs font-semibold text-white"
                    style={{ background: avatarGradient(ticket.assignedAgent) }}
                  >
                    {initials(ticket.assignedAgent)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{ticket.assignedAgent}</p>
                  <p className="text-[11px] text-muted-foreground">Support agent</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground italic">Unassigned</p>
            )}
          </div>

          {/* Contact info */}
          <div className="rounded-xl border bg-muted/30 p-3">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2">
              Contact
            </p>
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center gap-2">
                <User className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                <span className="truncate">{ticket.contactName || "—"}</span>
              </div>
              {ticket.contactEmail && (
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <a
                    href={`mailto:${ticket.contactEmail}`}
                    className="truncate hover:text-primary hover:underline"
                  >
                    {ticket.contactEmail}
                  </a>
                </div>
              )}
              {ticket.contactPhone && (
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <span className="font-mono text-xs">{ticket.contactPhone}</span>
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          {ticket.description && (
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Description
              </p>
              <div className="rounded-xl border bg-muted/20 p-3 text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">
                {ticket.description}
              </div>
            </div>
          )}

          {/* Notes */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <MessageSquarePlus className="w-3.5 h-3.5" /> Internal notes
                <span className="text-muted-foreground/60 normal-case tracking-normal">
                  ({notes.length})
                </span>
              </p>
            </div>
            <div className="space-y-2">
              <Textarea
                placeholder="Add an internal note (visible to your team only)…"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                rows={2}
                maxLength={1000}
                disabled={addingNote}
              />
              <div className="flex justify-end">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!noteText.trim() || addingNote}
                  onClick={handleAddNote}
                >
                  {addingNote ? (
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  ) : (
                    <MessageSquarePlus className="w-3.5 h-3.5 mr-1.5" />
                  )}
                  Add note
                </Button>
              </div>
            </div>
            {notes.length > 0 && (
              <div className="space-y-2 mt-1">
                {notes
                  .slice()
                  .reverse()
                  .map((n, i) => (
                    <div
                      key={`${n.at}-${i}`}
                      className="rounded-lg border bg-muted/30 p-2.5 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[11px] font-medium text-foreground/80">
                          {n.by}
                        </span>
                        <span className="text-[10px] text-muted-foreground tabular-nums">
                          {formatDateTime(n.at)}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">
                        {n.text}
                      </p>
                    </div>
                  ))}
              </div>
            )}
          </div>

          <Separator />

          {/* History timeline */}
          <div className="space-y-3">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" /> History
            </p>
            <div className="relative pl-5">
              <div className="absolute left-[7px] top-1.5 bottom-1.5 w-px bg-border" />
              <div className="space-y-3.5">
                {timeline.map((ev, i) => {
                  const Icon = ev.icon;
                  return (
                    <div key={i} className="relative">
                      <span className="absolute -left-5 top-0.5 w-3.5 h-3.5 rounded-full bg-background ring-2 ring-border grid place-items-center">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                      </span>
                      <div className="flex items-start gap-2">
                        <Icon className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm leading-tight">{ev.label}</p>
                          <p className="text-[11px] text-muted-foreground tabular-nums">
                            {formatDateTime(ev.at)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <SheetFooter className="px-5 py-3 border-t border-border bg-muted/20">
          <div className="flex items-center justify-between w-full text-[11px] text-muted-foreground">
            <span>
              Created {formatDateTime(ticket.createdAt)}
            </span>
            <span className="flex items-center gap-1">
              Updated {timeAgo(ticket.updatedAt)}
              {busy && <Loader2 className="w-3 h-3 animate-spin ml-1" />}
            </span>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

/* ----------- Skeletons ----------- */

function TicketCardSkeleton() {
  return (
    <div className="rounded-xl border bg-card p-3">
      <Skeleton className="h-3 w-20 mb-2" />
      <Skeleton className="h-4 w-full mb-1" />
      <Skeleton className="h-4 w-3/4 mb-2.5" />
      <div className="flex gap-1.5 mb-2.5">
        <Skeleton className="h-4 w-14 rounded-md" />
        <Skeleton className="h-4 w-14 rounded-md" />
      </div>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Skeleton className="w-5 h-5 rounded-full" />
          <Skeleton className="h-2.5 w-14" />
        </div>
        <Skeleton className="h-2.5 w-10" />
      </div>
    </div>
  );
}

function BoardSkeleton() {
  return (
    <div className="flex gap-4 overflow-x-auto scroll-thin pb-2">
      {COLUMNS.map((c) => (
        <div
          key={c.key}
          className="flex flex-col min-w-[280px] w-[280px] sm:w-[300px] shrink-0"
        >
          <div className={cn("h-1 rounded-full mb-2", c.accent)} />
          <div className="flex items-center justify-between px-1 mb-3">
            <div className="flex items-center gap-2">
              <span className={cn("w-2 h-2 rounded-full", c.dot)} />
              <Skeleton className="h-4 w-16" />
            </div>
            <Skeleton className="h-5 w-6 rounded-md" />
          </div>
          <div className="rounded-xl border border-dashed bg-muted/20 p-2">
            <div className="flex flex-col gap-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <TicketCardSkeleton key={i} />
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ============================================================ *
 * Main view
 * ============================================================ */

export function TicketsView() {
  const { setView } = useApp();
  const [tickets, setTickets] = React.useState<Ticket[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [priorityFilter, setPriorityFilter] = React.useState<TicketPriority | "all">("all");
  const [search, setSearch] = React.useState("");
  const [newOpen, setNewOpen] = React.useState(false);
  const [activeTicket, setActiveTicket] = React.useState<Ticket | null>(null);
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [overCol, setOverCol] = React.useState<TicketStatus | null>(null);
  const [busy, setBusy] = React.useState(false);

  // Local notes + history mirrors (keyed by ticket id)
  const notesRef = React.useRef<Map<string, NoteEntry[]>>(new Map());
  const [notesVersion, setNotesVersion] = React.useState(0);
  const historyRef = React.useRef<Map<string, HistoryEntry[]>>(new Map());
  const [historyVersion, setHistoryVersion] = React.useState(0);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  );

  /* ---- fetch ---- */
  const fetchTickets = React.useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (priorityFilter !== "all") params.set("priority", priorityFilter);
      const res = await fetch(`/api/tickets?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load tickets");
      const data: Ticket[] = await res.json();
      setTickets(data);
    } catch (err) {
      toast.error("Failed to load tickets", {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setLoading(false);
    }
  }, [priorityFilter]);

  React.useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  /* ---- client-side search filter ---- */
  const filteredTickets = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tickets;
    return tickets.filter(
      (t) =>
        t.subject.toLowerCase().includes(q) ||
        t.ticketNo.toLowerCase().includes(q) ||
        (t.contactName ?? "").toLowerCase().includes(q)
    );
  }, [tickets, search]);

  const byColumn = React.useMemo(() => {
    const map: Record<TicketStatus, Ticket[]> = {
      open: [],
      pending: [],
      resolved: [],
      closed: [],
      escalated: [],
    };
    for (const t of filteredTickets) map[t.status].push(t);
    // Sort: urgent first, then by updatedAt desc
    const prioRank: Record<TicketPriority, number> = { urgent: 0, high: 1, normal: 2, low: 3 };
    for (const k of Object.keys(map) as TicketStatus[]) {
      map[k].sort((a, b) => {
        const r = prioRank[a.priority] - prioRank[b.priority];
        if (r !== 0) return r;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
    }
    return map;
  }, [filteredTickets]);

  /* ---- stats ---- */
  const stats = React.useMemo(() => {
    const total = tickets.length;
    const open = tickets.filter((t) => t.status === "open").length;
    const urgent = tickets.filter((t) => t.priority === "urgent" && t.status !== "closed").length;
    const today = new Date();
    const resolvedToday = tickets.filter(
      (t) =>
        t.status === "resolved" && t.updatedAt && isSameDay(new Date(t.updatedAt), today)
    ).length;
    return { total, open, urgent, resolvedToday };
  }, [tickets]);

  /* ---- drag handlers ---- */
  function handleDragStart(e: DragStartEvent) {
    setActiveId(String(e.active.id));
  }

  async function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    setActiveId(null);
    setOverCol(null);
    if (!over) return;
    const ticketId = String(active.id);
    const newStatus = String(over.id) as TicketStatus;
    // If dropped on a card, find its column
    let targetStatus: TicketStatus = newStatus;
    if (!COLUMNS.find((c) => c.key === newStatus)) {
      // It's a card id — find its current status
      const overTicket = tickets.find((t) => t.id === ticketId);
      if (!overTicket) return;
      // Find the card we dropped onto
      const ontoCard = tickets.find((t) => t.id === newStatus);
      if (!ontoCard) return;
      targetStatus = ontoCard.status;
    }
    const ticket = tickets.find((t) => t.id === ticketId);
    if (!ticket) return;
    if (ticket.status === targetStatus) return;

    // Optimistic update
    const prevStatus = ticket.status;
    const optimisticUpdatedAt = new Date().toISOString();
    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId ? { ...t, status: targetStatus, updatedAt: optimisticUpdatedAt } : t
      )
    );
    // Track history locally
    appendHistory(ticketId, {
      at: optimisticUpdatedAt,
      action: `status→${targetStatus}`,
      by: "agent",
    });

    try {
      const res = await fetch(`/api/tickets/${ticketId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: targetStatus, by: "agent" }),
      });
      if (!res.ok) throw new Error("Failed to move ticket");
      const updated: Ticket = await res.json();
      // Merge server response (esp. updatedAt)
      setTickets((prev) =>
        prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t))
      );
      // Refresh active ticket in sheet if open
      setActiveTicket((prev) => (prev && prev.id === updated.id ? updated : prev));
      toast.success(`Moved to ${STATUS_BADGE[targetStatus].label}`, {
        description: `${ticket.ticketNo} — ${ticket.subject}`,
      });
    } catch (err) {
      // Revert
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId ? { ...t, status: prevStatus } : t
        )
      );
      toast.error("Could not move ticket", {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  }

  function handleDragOver(e: DragOverEvent) {
    if (!e.over) {
      setOverCol(null);
      return;
    }
    const id = String(e.over.id);
    const col = COLUMNS.find((c) => c.key === id);
    if (col) {
      setOverCol(col.key);
    } else {
      // It's a card; find its column
      const ontoTicket = tickets.find((t) => t.id === id);
      if (ontoTicket) setOverCol(ontoTicket.status);
    }
  }

  /* ---- helpers for notes/history ---- */
  function appendHistory(ticketId: string, entry: HistoryEntry) {
    const arr = historyRef.current.get(ticketId) ?? [];
    arr.push(entry);
    historyRef.current.set(ticketId, arr);
    setHistoryVersion((v) => v + 1);
  }

  function appendNote(ticketId: string, entry: NoteEntry) {
    const arr = notesRef.current.get(ticketId) ?? [];
    arr.push(entry);
    notesRef.current.set(ticketId, arr);
    setNotesVersion((v) => v + 1);
  }

  /* ---- sheet actions ---- */
  async function patchTicket(
    id: string,
    body: Record<string, unknown>,
    onSuccess: (updated: Ticket) => void,
    errorMsg = "Could not update ticket"
  ) {
    setBusy(true);
    try {
      const res = await fetch(`/api/tickets/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, by: "agent" }),
      });
      if (!res.ok) throw new Error(errorMsg);
      const updated: Ticket = await res.json();
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t)));
      setActiveTicket((prev) => (prev && prev.id === updated.id ? updated : prev));
      onSuccess(updated);
    } catch (err) {
      toast.error(errorMsg, {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  }

  function handleStatusChange(status: TicketStatus) {
    if (!activeTicket) return;
    if (activeTicket.status === status) return;
    const at = new Date().toISOString();
    patchTicket(activeTicket.id, { status }, (updated) => {
      appendHistory(updated.id, { at, action: `status→${status}`, by: "agent" });
      toast.success(`Status set to ${STATUS_BADGE[status].label}`);
    });
  }

  function handlePriorityChange(priority: TicketPriority) {
    if (!activeTicket) return;
    if (activeTicket.priority === priority) return;
    const at = new Date().toISOString();
    patchTicket(activeTicket.id, { priority }, () => {
      appendHistory(activeTicket.id, { at, action: `priority→${priority}`, by: "agent" });
      toast.success(`Priority set to ${PRIORITY_META[priority].label}`);
    });
  }

  function handleAddNote(text: string) {
    if (!activeTicket) return;
    const at = new Date().toISOString();
    appendNote(activeTicket.id, { at, text, by: "agent" });
    appendHistory(activeTicket.id, { at, action: "note", by: "agent" });
    // Fire-and-forget server persist
    fetch(`/api/tickets/${activeTicket.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes: text, by: "agent" }),
    }).catch(() => {
      toast.error("Note could not be saved to server");
    });
  }

  function openTicket(t: Ticket) {
    setActiveTicket(t);
    setSheetOpen(true);
  }

  function handleCreated(t: Ticket) {
    setTickets((prev) => [t, ...prev]);
    appendHistory(t.id, { at: new Date().toISOString(), action: "created", by: "system" });
  }

  const activeTicketForOverlay = activeId
    ? tickets.find((t) => t.id === activeId)
    : null;

  return (
    <div className="h-full overflow-y-auto scroll-thin">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto space-y-5">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3"
        >
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
                <TicketIcon className="w-4 h-4" />
              </span>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-balance">
                Tickets
              </h1>
            </div>
            <p className="text-sm text-muted-foreground">
              Track, prioritise and resolve customer support tickets across your workspace.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setView("inbox")}
              className="hidden sm:inline-flex"
            >
              <Inbox className="w-4 h-4 mr-1.5" /> Inbox
            </Button>
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Plus className="w-4 h-4 mr-1.5" /> New Ticket
            </Button>
          </div>
        </motion.div>

        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <StatCard
            icon={TicketIcon}
            label="Total tickets"
            value={stats.total}
            accent={{ bg: "bg-primary/10", text: "text-primary", ring: "ring-primary/20" }}
            delay={0.04}
          />
          <StatCard
            icon={Inbox}
            label="Open"
            value={stats.open}
            accent={{ bg: "bg-emerald-500/10", text: "text-emerald-500", ring: "ring-emerald-500/20" }}
            delay={0.08}
          />
          <StatCard
            icon={AlertTriangle}
            label="Urgent (active)"
            value={stats.urgent}
            accent={{ bg: "bg-rose-500/10", text: "text-rose-500", ring: "ring-rose-500/20" }}
            delay={0.12}
          />
          <StatCard
            icon={CheckCircle2}
            label="Resolved today"
            value={stats.resolvedToday}
            accent={{ bg: "bg-teal-500/10", text: "text-teal-500", ring: "ring-teal-500/20" }}
            delay={0.16}
          />
        </div>

        {/* Filter toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search subject, ticket no, contact…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-muted-foreground hidden sm:block" />
            <Select
              value={priorityFilter}
              onValueChange={(v) => setPriorityFilter(v as TicketPriority | "all")}
            >
              <SelectTrigger className="h-9 w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRIORITY_FILTERS.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="hidden md:flex items-center text-[11px] text-muted-foreground ml-auto">
            <span className="tabular-nums">{filteredTickets.length}</span> shown
            {priorityFilter !== "all" || search ? " (filtered)" : ""}
          </div>
        </div>

        {/* Board */}
        {loading ? (
          <BoardSkeleton />
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
            onDragCancel={() => {
              setActiveId(null);
              setOverCol(null);
            }}
          >
            <div className="flex gap-4 overflow-x-auto scroll-thin pb-2 -mx-1 px-1">
              {COLUMNS.map((c) => (
                <Column
                  key={c.key}
                  meta={c}
                  tickets={byColumn[c.key]}
                  onOpen={openTicket}
                  isOver={overCol === c.key}
                />
              ))}
            </div>

            <DragOverlay dropAnimation={{ duration: 200, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }}>
              {activeTicketForOverlay ? (
                <TicketCard
                  ticket={activeTicketForOverlay}
                  onOpen={() => {}}
                  isOverlay
                />
              ) : null}
            </DragOverlay>
          </DndContext>
        )}

        {/* Empty state when no tickets at all and not loading */}
        {!loading && tickets.length === 0 && (
          <Card className="p-10 text-center gradient-mesh">
            <div className="mx-auto w-12 h-12 rounded-xl bg-primary/10 text-primary grid place-items-center ring-1 ring-primary/20 mb-3">
              <TicketIcon className="w-6 h-6" />
            </div>
            <p className="text-base font-medium">No tickets yet</p>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
              When customers raise issues through WhatsApp flows or manually, they will appear here as cards on the Kanban board.
            </p>
            <Button size="sm" className="mt-4" onClick={() => setNewOpen(true)}>
              <Plus className="w-4 h-4 mr-1.5" /> Create your first ticket
            </Button>
          </Card>
        )}
      </div>

      <NewTicketDialog
        open={newOpen}
        onOpenChange={setNewOpen}
        onCreated={handleCreated}
      />

      <TicketDetailSheet
        ticket={activeTicket}
        open={sheetOpen}
        onOpenChange={(v) => {
          setSheetOpen(v);
          if (!v) setActiveTicket(null);
        }}
        onStatusChange={handleStatusChange}
        onPriorityChange={handlePriorityChange}
        notes={
          activeTicket ? notesRef.current.get(activeTicket.id) ?? [] : []
        }
        history={
          activeTicket ? historyRef.current.get(activeTicket.id) ?? [] : []
        }
        onAddNote={handleAddNote}
        busy={busy}
      />

      {/* Re-render trigger for ref-based notes/history mirrors */}
      <span className="hidden" aria-hidden data-version={`${notesVersion}-${historyVersion}`} />
    </div>
  );
}
