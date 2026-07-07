"use client";

import * as React from "react";
import {
  Search, Pin, PinOff, MoreVertical, Phone, Video, ArrowLeft, Send, Paperclip,
  Smile, Image as ImageIcon, FileText, Mic, Check, CheckCheck, AlertTriangle,
  Clock, X, ChevronRight, Tag, UserCircle2, Mail, Building2, StickyNote,
  Plus, MessageSquare, Ticket, ExternalLink, Hash, CircleDot, Archive,
  Inbox as InboxIcon, Filter, AtSign, Calendar, Trash2, Pencil, CornerUpLeft,
  BellOff, Bell, Ban, Star,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip, TooltipContent, TooltipTrigger, TooltipProvider,
} from "@/components/ui/tooltip";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useApp } from "@/lib/store";
import { toast } from "sonner";
import type { Chat, ChatMessage } from "@/lib/types";

/* ============================================================ *
 * Types
 * ============================================================ */

type ChatSummary = {
  id: string;
  contactId: string;
  contactName: string;
  contactPhone: string;
  status: "open" | "pending" | "resolved" | "closed";
  pinned: boolean;
  archived: boolean;
  unread: number;
  lastMessage?: string;
  lastMessageAt?: string;
  assignedAgent?: string | null;
  avatarColor: string;
};

type ChatDetail = {
  id: string;
  contactId: string;
  contactName: string;
  contactPhone: string;
  contactEmail?: string | null;
  contactCompany?: string | null;
  status: "open" | "pending" | "resolved" | "closed";
  pinned: boolean;
  unread: number;
  assignedAgent?: string | null;
  avatarColor: string;
  messages: ChatMessage[];
};

type FilterTab = "all" | "unread" | "pinned" | "open";

type MobilePane = "list" | "thread" | "info";

type Note = {
  id: string;
  body: string;
  author: string;
  createdAt: string;
};

type TimelineEvent = {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  time: string;
  tone: "emerald" | "teal" | "amber" | "rose" | "zinc";
};

/* ============================================================ *
 * Helpers
 * ============================================================ */

function initials(name: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function timeAgo(iso?: string): string {
  if (!iso) return "";
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 604800) return `${Math.floor(s / 86400)}d`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function clockTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function dateLabel(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((startOfToday.getTime() - startOfDay.getTime()) / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return d.toLocaleDateString(undefined, { weekday: "long" });
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: d.getFullYear() === now.getFullYear() ? undefined : "numeric" });
}

function sameDay(a: string, b: string): boolean {
  const da = new Date(a), db = new Date(b);
  return da.getFullYear() === db.getFullYear() && da.getMonth() === db.getMonth() && da.getDate() === db.getDate();
}

// WhatsApp markdown: *bold* _italic_ ~strike~ `mono`
function renderWhatsAppText(text: string): React.ReactNode[] {
  if (!text) return [];
  const result: React.ReactNode[] = [];
  const regex = /(\*[^*\n]+?\*|_[^_\n]+?_|~[^~\n]+?~|`[^`\n]+?`)/g;
  let lastIdx = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > lastIdx) {
      result.push(<React.Fragment key={k++}>{text.slice(lastIdx, m.index)}</React.Fragment>);
    }
    const token = m[0];
    const inner = token.slice(1, -1);
    if (token.startsWith("*")) {
      result.push(<strong key={k++} className="font-bold">{inner}</strong>);
    } else if (token.startsWith("_")) {
      result.push(<em key={k++} className="italic">{inner}</em>);
    } else if (token.startsWith("~")) {
      result.push(<s key={k++} className="line-through opacity-90">{inner}</s>);
    } else {
      result.push(<code key={k++} className="font-mono bg-black/20 px-1 py-0.5 rounded text-[0.85em]">{inner}</code>);
    }
    lastIdx = m.index + token.length;
  }
  if (lastIdx < text.length) {
    result.push(<React.Fragment key={k++}>{text.slice(lastIdx)}</React.Fragment>);
  }
  return result;
}

const STATUS_STYLES: Record<ChatSummary["status"], { label: string; dot: string; text: string; bg: string }> = {
  open: { label: "Open", dot: "bg-emerald-500", text: "text-emerald-500", bg: "bg-emerald-500/10" },
  pending: { label: "Pending", dot: "bg-amber-500", text: "text-amber-500", bg: "bg-amber-500/10" },
  resolved: { label: "Resolved", dot: "bg-teal-500", text: "text-teal-500", bg: "bg-teal-500/10" },
  closed: { label: "Closed", dot: "bg-zinc-500", text: "text-zinc-500", bg: "bg-zinc-500/10" },
};

const EMOJIS = ["😀","😂","🥰","😎","😇","🤔","😴","😭","😡","🤯","🥳","🤗","👍","👎","👏","🙏","💪","🤝","👋","✌️","✨","🔥","💯","⭐","🎉","🎁","❤️","💚","💜","💙","💛","🧡","🤍","🖤","💔","✅","❌","⚠️","📞","📱","💬","📝","📌","📎","🔗","📅","🕒","✈️","🚀","🌟","🌈"];

/* ============================================================ *
 * Avatar
 * ============================================================ */

function ChatAvatar({ name, color, size = 40, online }: { name: string; color: string; size?: number; online?: boolean }) {
  // color is like "hsl(120 65% 50%)"
  const c2 = color.replace(/hsl\((\d+)\s+([^)]+)\)/, "hsl($1 $2)").replace(/(\d+)\s+(\d+%)\s+(\d+%)/, "$1 $2 $3");
  // Derive a darker variant for the gradient end.
  const hueMatch = c2.match(/hsl\((\d+)/);
  const hue = hueMatch ? hueMatch[1] : "160";
  const grad = `linear-gradient(135deg, hsl(${hue} 65% 50%), hsl(${(parseInt(hue) + 40) % 360} 60% 42%))`;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <div
        className="w-full h-full rounded-full grid place-items-center text-white font-semibold shadow-sm ring-1 ring-black/5"
        style={{ background: grad, fontSize: size * 0.36 }}
      >
        {initials(name)}
      </div>
      {online && (
        <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-background" />
      )}
    </div>
  );
}

/* ============================================================ *
 * Read-receipt icon
 * ============================================================ */

function Receipt({ status }: { status: ChatMessage["status"] }) {
  if (status === "failed") return <AlertTriangle className="w-3.5 h-3.5 text-rose-400" aria-label="Failed" />;
  if (status === "pending" || status === "sent") return <Check className="w-3.5 h-3.5 text-white/70" aria-label="Sent" />;
  if (status === "delivered") return <CheckCheck className="w-3.5 h-3.5 text-white/70" aria-label="Delivered" />;
  if (status === "read") return <CheckCheck className="w-3.5 h-3.5 text-teal-100" aria-label="Read" />;
  return null;
}

/* ============================================================ *
 * Main component
 * ============================================================ */

export function InboxView() {
  const { setView } = useApp();

  const [chats, setChats] = React.useState<ChatSummary[]>([]);
  const [loadingList, setLoadingList] = React.useState(true);
  const [filter, setFilter] = React.useState<FilterTab>("all");
  const [q, setQ] = React.useState("");
  const [debouncedQ, setDebouncedQ] = React.useState("");

  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [activeChat, setActiveChat] = React.useState<ChatDetail | null>(null);
  const [loadingThread, setLoadingThread] = React.useState(false);

  const [mobilePane, setMobilePane] = React.useState<MobilePane>("list");
  const [showInfo, setShowInfo] = React.useState(false); // right panel toggle (desktop)

  const [draft, setDraft] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [typing, setTyping] = React.useState(false);

  // Notes + tags (local state keyed by chat id)
  const [notesMap, setNotesMap] = React.useState<Record<string, Note[]>>({});
  const [tagsMap, setTagsMap] = React.useState<Record<string, string[]>>({});
  const [noteInput, setNoteInput] = React.useState("");
  const [tagInput, setTagInput] = React.useState("");

  const [statusSelect, setStatusSelect] = React.useState<ChatSummary["status"]>("open");
  const [assigneeSelect, setAssigneeSelect] = React.useState<string>("unassigned");

  const messagesEndRef = React.useRef<HTMLDivElement | null>(null);
  const messagesScrollRef = React.useRef<HTMLDivElement | null>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);
  const pollRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const typingTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  /* ---------- Debounced search ---------- */
  React.useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  /* ---------- Fetch chat list ---------- */
  const fetchChats = React.useCallback(async () => {
    setLoadingList(true);
    try {
      const params = new URLSearchParams();
      params.set("filter", filter);
      if (debouncedQ) params.set("q", debouncedQ);
      const res = await fetch(`/api/chats?${params.toString()}`, { cache: "no-store" });
      const data = (await res.json()) as ChatSummary[];
      setChats(data);
    } catch {
      toast.error("Failed to load inbox");
    } finally {
      setLoadingList(false);
    }
  }, [filter, debouncedQ]);

  React.useEffect(() => { fetchChats(); }, [fetchChats]);

  /* ---------- Auto-select first chat on desktop ---------- */
  React.useEffect(() => {
    if (!loadingList && chats.length > 0 && !selectedId) {
      const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
      if (isDesktop) {
        selectChat(chats[0].id);
      }
    }
  }, [loadingList, chats, selectedId]);

  /* ---------- Select + load chat thread ---------- */
  const selectChat = React.useCallback(async (id: string) => {
    setSelectedId(id);
    setMobilePane("thread");
    setLoadingThread(true);
    setActiveChat(null);
    setDraft("");
    setTyping(false);
    try {
      const res = await fetch(`/api/chats/${id}`, { cache: "no-store" });
      const data = (await res.json()) as ChatDetail;
      setActiveChat(data);
      setStatusSelect(data.status);
      setAssigneeSelect(data.assignedAgent ?? "unassigned");
      // Initialize tags if missing
      setTagsMap((m) => m[id] ? m : { ...m, [id]: deriveTags(data) });
      // Initialize notes if missing
      setNotesMap((m) => m[id] ? m : { ...m, [id]: deriveNotes(data) });
      // Mark unread -> 0 in left list
      setChats((prev) => prev.map((c) => c.id === id ? { ...c, unread: 0 } : c));
    } catch {
      toast.error("Failed to load conversation");
    } finally {
      setLoadingThread(false);
    }
  }, []);

  /* ---------- Scroll to bottom on new messages ---------- */
  React.useEffect(() => {
    if (activeChat && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [activeChat?.messages.length, typing]);

  /* ---------- Typing indicator simulation ---------- */
  // When the last inbound message was the most recent, occasionally show "typing…" after a delay.
  React.useEffect(() => {
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    setTyping(false);
    if (!activeChat || activeChat.messages.length === 0) return;
    const last = activeChat.messages[activeChat.messages.length - 1];
    if (last.direction !== "inbound") return;
    // ~45% chance to show typing after 2.5s, then hide after 3s.
    typingTimeoutRef.current = setTimeout(() => {
      if (Math.random() < 0.45) {
        setTyping(true);
        setTimeout(() => setTyping(false), 3200);
      }
    }, 2500);
    return () => { if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current); };
  }, [activeChat]);

  /* ---------- Poll for status transitions after sending ---------- */
  React.useEffect(() => {
    if (!activeChat) return;
    const hasPending = activeChat.messages.some((m) => m.direction === "outbound" && (m.status === "sent" || m.status === "delivered" || m.status === "pending"));
    if (!hasPending) return;
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/chats/${activeChat.id}`, { cache: "no-store" });
        const data = (await res.json()) as ChatDetail;
        setActiveChat((prev) => {
          if (!prev) return prev;
          // Merge status updates for existing messages; preserve optimistic ones.
          const byId = new Map(data.messages.map((m) => [m.id, m]));
          const merged = prev.messages.map((m) => byId.get(m.id) ?? m);
          // Append any new inbound messages
          const known = new Set(prev.messages.map((m) => m.id));
          for (const m of data.messages) {
            if (!known.has(m.id)) merged.push(m);
          }
          return { ...prev, messages: merged };
        });
      } catch { /* ignore */ }
    }, 1800);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [activeChat?.id, activeChat?.messages]);

  /* ---------- Composer auto-grow ---------- */
  React.useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
  }, [draft]);

  /* ---------- Send message (optimistic) ---------- */
  async function sendMessage() {
    if (!activeChat || !draft.trim() || sending) return;
    const body = draft.trim();
    setDraft("");
    setSending(true);

    const optimisticId = `opt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const optimisticMsg: ChatMessage = {
      id: optimisticId,
      chatId: activeChat.id,
      direction: "outbound",
      type: "text",
      body,
      status: "pending",
      fromMe: true,
      createdAt: new Date().toISOString(),
    };
    setActiveChat((prev) => prev ? { ...prev, messages: [...prev.messages, optimisticMsg] } : prev);
    setChats((prev) => prev.map((c) => c.id === activeChat.id ? { ...c, lastMessage: body, lastMessageAt: optimisticMsg.createdAt, unread: 0 } : c));

    try {
      const res = await fetch(`/api/chats/${activeChat.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body, type: "text" }),
      });
      if (!res.ok) throw new Error("send failed");
      const serverMsg = (await res.json()) as ChatMessage;
      setActiveChat((prev) => {
        if (!prev) return prev;
        const msgs = prev.messages.map((m) => m.id === optimisticId ? { ...serverMsg, chatId: prev.id } : m);
        return { ...prev, messages: msgs };
      });
    } catch {
      // Mark as failed
      setActiveChat((prev) => prev ? { ...prev, messages: prev.messages.map((m) => m.id === optimisticId ? { ...m, status: "failed" as const } : m) } : prev);
      toast.error("Message failed to send");
    } finally {
      setSending(false);
    }
  }

  /* ---------- Composer keydown ---------- */
  function onComposerKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  /* ---------- Attachment popover insert (UI-only) ---------- */
  function attachPlaceholder(type: "image" | "document" | "emoji" | "voice") {
    const map: Record<string, string> = {
      image: "[📷 Image attachment — file picker would open]",
      document: "[📄 Document attachment — file picker would open]",
      emoji: "🙂",
      voice: "[🎤 Voice note — recording would start]",
    };
    setDraft((d) => (d ? d + " " : "") + map[type]);
    toast.info(`Attachment: ${type}`, { description: "Attachment uploads are demo-only in this build." });
  }

  /* ---------- Pin toggle (local) ---------- */
  function togglePin(id: string) {
    setChats((prev) => prev.map((c) => c.id === id ? { ...c, pinned: !c.pinned } : c).sort((a, b) => Number(b.pinned) - Number(a.pinned)));
    if (activeChat?.id === id) setActiveChat((p) => p ? { ...p, pinned: !p.pinned } : p);
    toast.success(activeChat?.id === id && activeChat.pinned ? "Unpinned conversation" : "Pinned conversation");
  }

  /* ---------- Status change (local) ---------- */
  function onStatusChange(v: ChatSummary["status"]) {
    setStatusSelect(v);
    if (!activeChat) return;
    setActiveChat((p) => p ? { ...p, status: v } : p);
    setChats((prev) => prev.map((c) => c.id === activeChat.id ? { ...c, status: v } : c));
    toast.success(`Status set to ${STATUS_STYLES[v].label}`);
  }

  function onAssigneeChange(v: string) {
    setAssigneeSelect(v);
    if (!activeChat) return;
    const name = v === "unassigned" ? null : v;
    setActiveChat((p) => p ? { ...p, assignedAgent: name } : p);
    setChats((prev) => prev.map((c) => c.id === activeChat.id ? { ...c, assignedAgent: name } : c));
    toast.success(v === "unassigned" ? "Conversation unassigned" : `Assigned to ${v}`);
  }

  /* ---------- Notes ---------- */
  function addNote() {
    if (!activeChat || !noteInput.trim()) return;
    const note: Note = {
      id: `note_${Date.now()}`,
      body: noteInput.trim(),
      author: "Aarav Mehta",
      createdAt: new Date().toISOString(),
    };
    setNotesMap((m) => ({ ...m, [activeChat.id]: [note, ...(m[activeChat.id] ?? [])] }));
    setNoteInput("");
    toast.success("Note saved");
  }

  function deleteNote(noteId: string) {
    if (!activeChat) return;
    setNotesMap((m) => ({ ...m, [activeChat.id]: (m[activeChat.id] ?? []).filter((n) => n.id !== noteId) }));
  }

  /* ---------- Tags ---------- */
  function addTag() {
    if (!activeChat || !tagInput.trim()) return;
    const t = tagInput.trim().replace(/^#/, "");
    setTagsMap((m) => {
      const cur = m[activeChat.id] ?? [];
      if (cur.includes(t)) return m;
      return { ...m, [activeChat.id]: [...cur, t] };
    });
    setTagInput("");
  }
  function removeTag(t: string) {
    if (!activeChat) return;
    setTagsMap((m) => ({ ...m, [activeChat.id]: (m[activeChat.id] ?? []).filter((x) => x !== t) }));
  }

  /* ---------- Create ticket ---------- */
  function createTicket() {
    if (!activeChat) return;
    toast.success("Ticket created from chat", {
      description: `TKT-${Math.floor(100000 + Math.random() * 900000)} · ${activeChat.contactName}`,
      action: { label: "Open", onClick: () => setView("tickets") },
    });
  }

  /* ---------- Derived ---------- */
  const pinnedChats = chats.filter((c) => c.pinned);
  const otherChats = chats.filter((c) => !c.pinned);
  const notes = activeChat ? (notesMap[activeChat.id] ?? []) : [];
  const tags = activeChat ? (tagsMap[activeChat.id] ?? []) : [];
  const timeline = activeChat ? buildTimeline(activeChat) : [];

  /* ============================================================ *
   * Render
   * ============================================================ */
  return (
    <TooltipProvider delayDuration={250}>
      <div className="h-full flex bg-background overflow-hidden">
        {/* ============ LEFT PANE — conversation list ============ */}
        <aside
          className={cn(
            "w-full lg:w-[340px] xl:w-[360px] shrink-0 border-r border-border bg-card flex flex-col min-h-0",
            mobilePane === "list" ? "flex" : "hidden lg:flex"
          )}
        >
          {/* Header */}
          <div className="px-4 pt-4 pb-3 border-b border-border space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 grid place-items-center shadow-sm">
                  <InboxIcon className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h1 className="text-base font-semibold leading-none">Inbox</h1>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{chats.length} conversations</p>
                </div>
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => toast.info("All caught up — no new messages")}>
                    <Filter className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Inbox filters</TooltipContent>
              </Tooltip>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by name or number…"
                className="pl-8 pr-8 h-9 bg-muted/60 border-transparent focus-visible:border-border text-sm rounded-lg"
              />
              {q && (
                <button
                  onClick={() => setQ("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter tabs */}
            <div className="flex items-center gap-1 -mx-1 px-1 overflow-x-auto scroll-thin pb-0.5">
              {([
                { id: "all", label: "All" },
                { id: "unread", label: "Unread" },
                { id: "pinned", label: "Pinned" },
                { id: "open", label: "Open" },
              ] as { id: FilterTab; label: string }[]).map((t) => (
                <button
                  key={t.id}
                  onClick={() => setFilter(t.id)}
                  className={cn(
                    "px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap",
                    filter === t.id
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto scroll-thin min-h-0">
            {loadingList ? (
              <ListSkeleton />
            ) : chats.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full px-6 text-center text-muted-foreground">
                <div className="w-14 h-14 rounded-2xl bg-muted grid place-items-center mb-3">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <p className="text-sm font-medium">No conversations</p>
                <p className="text-xs mt-1">{q ? `No chats match "${q}".` : "Try a different filter."}</p>
              </div>
            ) : (
              <>
                {pinnedChats.length > 0 && (
                  <div className="px-3 pt-2 pb-1">
                    <div className="px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70 flex items-center gap-1">
                      <Pin className="w-3 h-3" /> Pinned
                    </div>
                  </div>
                )}
                {pinnedChats.map((c) => (
                  <ChatRow
                    key={c.id}
                    chat={c}
                    active={selectedId === c.id}
                    onClick={() => selectChat(c.id)}
                    onPin={() => togglePin(c.id)}
                  />
                ))}
                {pinnedChats.length > 0 && otherChats.length > 0 && (
                  <div className="mx-3 my-1 border-t border-border/60" />
                )}
                {otherChats.map((c) => (
                  <ChatRow
                    key={c.id}
                    chat={c}
                    active={selectedId === c.id}
                    onClick={() => selectChat(c.id)}
                    onPin={() => togglePin(c.id)}
                  />
                ))}
              </>
            )}
          </div>
        </aside>

        {/* ============ CENTER PANE — message thread ============ */}
        <section
          className={cn(
            "flex-1 flex flex-col min-w-0 min-h-0 bg-background",
            mobilePane === "thread" ? "flex" : "hidden lg:flex"
          )}
        >
          {(!activeChat && !loadingThread) ? (
            <EmptyThread />
          ) : (
            <>
              {/* Thread header */}
              <header className="h-16 shrink-0 border-b border-border px-3 sm:px-4 flex items-center gap-2 bg-card/60 backdrop-blur-sm">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" className="lg:hidden h-9 w-9" onClick={() => setMobilePane("list")}>
                      <ArrowLeft className="w-5 h-5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Back to conversations</TooltipContent>
                </Tooltip>

                {loadingThread || !activeChat ? (
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <Skeleton className="w-10 h-10 rounded-full" />
                    <div className="space-y-1.5">
                      <Skeleton className="h-3 w-32" />
                      <Skeleton className="h-2.5 w-24" />
                    </div>
                  </div>
                ) : (
                  <>
                    <button
                      onClick={() => { setMobilePane("info"); }}
                      className="flex items-center gap-3 flex-1 min-w-0 text-left group"
                    >
                      <ChatAvatar name={activeChat.contactName} color={activeChat.avatarColor} size={40} online />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold truncate group-hover:text-primary transition-colors">{activeChat.contactName}</span>
                          <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", STATUS_STYLES[activeChat.status].dot)} />
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate flex items-center gap-1.5">
                          <Phone className="w-3 h-3" />
                          <span className="font-mono">{activeChat.contactPhone || "—"}</span>
                          <span className="opacity-50">·</span>
                          <span className="text-emerald-500">online</span>
                        </div>
                      </div>
                    </button>

                    {/* Action icons */}
                    <div className="flex items-center gap-0.5 shrink-0">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground" onClick={() => toast.info("Search in chat")}>
                            <Search className="w-[18px] h-[18px]" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Search in chat</TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground" onClick={() => togglePin(activeChat.id)}>
                            {activeChat.pinned ? <PinOff className="w-[18px] h-[18px]" /> : <Pin className="w-[18px] h-[18px]" />}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>{activeChat.pinned ? "Unpin" : "Pin"} conversation</TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground" onClick={() => setShowInfo((s) => !s)}>
                            <UserCircle2 className="w-[18px] h-[18px]" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Contact info</TooltipContent>
                      </Tooltip>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground">
                            <MoreVertical className="w-[18px] h-[18px]" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                          <DropdownMenuLabel>Conversation</DropdownMenuLabel>
                          <DropdownMenuItem onClick={() => togglePin(activeChat.id)}>
                            {activeChat.pinned ? <PinOff className="w-4 h-4 mr-2" /> : <Pin className="w-4 h-4 mr-2" />}
                            {activeChat.pinned ? "Unpin" : "Pin"}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => toast.success("Marked as unread")}>
                            <MessageSquare className="w-4 h-4 mr-2" /> Mark as unread
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => toast.success("Muted notifications")}>
                            <BellOff className="w-4 h-4 mr-2" /> Mute notifications
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={createTicket}>
                            <Ticket className="w-4 h-4 mr-2" /> Create ticket
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setView("contacts")}>
                            <ExternalLink className="w-4 h-4 mr-2" /> Open contact
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-rose-500 focus:text-rose-500" onClick={() => toast.info("Conversation archived")}>
                            <Archive className="w-4 h-4 mr-2" /> Archive chat
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </>
                )}
              </header>

              {/* Messages */}
              <div
                ref={messagesScrollRef}
                className="flex-1 overflow-y-auto scroll-thin min-h-0 px-3 sm:px-6 py-4"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 25% 10%, color-mix(in oklch, var(--primary) 4%, transparent) 0px, transparent 50%), radial-gradient(circle at 75% 90%, color-mix(in oklch, var(--chart-3) 4%, transparent) 0px, transparent 50%)",
                }}
              >
                {loadingThread || !activeChat ? (
                  <ThreadSkeleton />
                ) : (
                  <div className="max-w-3xl mx-auto space-y-1">
                    {activeChat.messages.length === 0 && (
                      <div className="text-center py-12 text-muted-foreground">
                        <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">No messages yet. Say hello 👋</p>
                      </div>
                    )}
                    {activeChat.messages.map((m, i) => {
                      const prev = activeChat.messages[i - 1];
                      const showDate = !prev || !sameDay(prev.createdAt, m.createdAt);
                      return (
                        <React.Fragment key={m.id}>
                          {showDate && <DateSeparator iso={m.createdAt} />}
                          <MessageBubble message={m} />
                        </React.Fragment>
                      );
                    })}

                    {/* Typing indicator */}
                    <AnimatePresence>
                      {typing && (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 6 }}
                          transition={{ duration: 0.18 }}
                          className="flex justify-start mt-2"
                        >
                          <div className="bg-muted rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
                            <div className="flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: "0ms" }} />
                              <span className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: "150ms" }} />
                              <span className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: "300ms" }} />
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div ref={messagesEndRef} className="h-1" />
                  </div>
                )}
              </div>

              {/* Composer */}
              <div className="shrink-0 border-t border-border bg-card/60 backdrop-blur-sm px-3 sm:px-4 py-3">
                <div className="max-w-3xl mx-auto flex items-end gap-2">
                  {/* Attachments */}
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground shrink-0 rounded-full hover:bg-accent" disabled={!activeChat}>
                        <Paperclip className="w-[18px] h-[18px]" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent side="top" align="start" className="w-44 p-1.5">
                      <button
                        onClick={() => attachPlaceholder("image")}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm hover:bg-accent transition-colors"
                      >
                        <ImageIcon className="w-4 h-4 text-emerald-500" /> Photo
                      </button>
                      <button
                        onClick={() => attachPlaceholder("document")}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm hover:bg-accent transition-colors"
                      >
                        <FileText className="w-4 h-4 text-teal-500" /> Document
                      </button>
                      <button
                        onClick={() => attachPlaceholder("voice")}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm hover:bg-accent transition-colors"
                      >
                        <Mic className="w-4 h-4 text-amber-500" /> Voice note
                      </button>
                    </PopoverContent>
                  </Popover>

                  {/* Emoji */}
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground shrink-0 rounded-full hover:bg-accent" disabled={!activeChat}>
                        <Smile className="w-[18px] h-[18px]" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent side="top" align="start" className="w-64 p-2">
                      <div className="grid grid-cols-10 gap-0.5 max-h-48 overflow-y-auto scroll-thin">
                        {EMOJIS.map((e) => (
                          <button
                            key={e}
                            onClick={() => setDraft((d) => d + e)}
                            className="aspect-square text-lg hover:bg-accent rounded transition-colors"
                          >
                            {e}
                          </button>
                        ))}
                      </div>
                    </PopoverContent>
                  </Popover>

                  {/* Textarea */}
                  <div className="flex-1 min-w-0 relative">
                    <Textarea
                      ref={textareaRef}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={onComposerKeyDown}
                      placeholder="Type a message…  (Enter to send · Shift+Enter for newline)"
                      rows={1}
                      disabled={!activeChat}
                      className="resize-none bg-muted/60 border-transparent focus-visible:border-border rounded-2xl min-h-[40px] max-h-[160px] py-2.5 pr-3 text-sm leading-relaxed scroll-thin"
                    />
                  </div>

                  {/* Send */}
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        size="icon"
                        onClick={sendMessage}
                        disabled={!draft.trim() || sending || !activeChat}
                        className="h-10 w-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 hover:from-emerald-500 hover:to-teal-600 shadow-md shrink-0"
                      >
                        {sending ? (
                          <motion.span
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                          >
                            <CircleDot className="w-[18px] h-[18px]" />
                          </motion.span>
                        ) : (
                          <Send className="w-[18px] h-[18px]" />
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="top">Send (Enter)</TooltipContent>
                  </Tooltip>
                </div>
              </div>
            </>
          )}
        </section>

        {/* ============ RIGHT PANE — contact info ============ */}
        <aside
          className={cn(
            "w-full lg:w-[300px] xl:w-[320px] shrink-0 border-l border-border bg-card flex-col min-h-0",
            "hidden",
            mobilePane === "info" && "flex lg:hidden",
            showInfo && "lg:flex"
          )}
        >
          {activeChat && !loadingThread ? (
            <div className="flex flex-col h-full min-h-0">
              {/* Header (mobile) */}
              <div className="lg:hidden h-14 shrink-0 border-b border-border px-3 flex items-center gap-2">
                <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setMobilePane("thread")}>
                  <ArrowLeft className="w-5 h-5" />
                </Button>
                <span className="text-sm font-semibold">Contact info</span>
              </div>

              <div className="flex-1 overflow-y-auto scroll-thin min-h-0">
                {/* Profile */}
                <div className="px-5 pt-6 pb-5 flex flex-col items-center text-center border-b border-border">
                  <ChatAvatar name={activeChat.contactName} color={activeChat.avatarColor} size={72} online />
                  <h2 className="mt-3 text-base font-semibold">{activeChat.contactName}</h2>
                  <p className="text-xs text-muted-foreground font-mono mt-0.5">{activeChat.contactPhone || "—"}</p>
                  <div className="flex items-center gap-1.5 mt-2">
                    <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium", STATUS_STYLES[activeChat.status].bg, STATUS_STYLES[activeChat.status].text)}>
                      <span className={cn("w-1.5 h-1.5 rounded-full", STATUS_STYLES[activeChat.status].dot)} />
                      {STATUS_STYLES[activeChat.status].label}
                    </span>
                    {activeChat.pinned && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-primary/10 text-primary">
                        <Pin className="w-3 h-3" /> Pinned
                      </span>
                    )}
                  </div>
                </div>

                {/* Contact details */}
                <div className="px-5 py-4 space-y-3 border-b border-border">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70 mb-1">Contact</h3>
                  {activeChat.contactEmail && (
                    <InfoRow icon={Mail} label="Email" value={activeChat.contactEmail} />
                  )}
                  {activeChat.contactCompany && (
                    <InfoRow icon={Building2} label="Company" value={activeChat.contactCompany} />
                  )}
                  <InfoRow icon={Phone} label="Phone" value={activeChat.contactPhone || "—"} mono />
                  <InfoRow icon={Hash} label="Contact ID" value={`#${activeChat.contactId.slice(-6)}`} mono />
                </div>

                {/* Status + assignee */}
                <div className="px-5 py-4 space-y-3 border-b border-border">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70 mb-1">Workflow</h3>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1.5 block">Status</label>
                    <Select value={statusSelect} onValueChange={(v) => onStatusChange(v as ChatSummary["status"])}>
                      <SelectTrigger className="h-9 rounded-lg"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="open">🟢 Open</SelectItem>
                        <SelectItem value="pending">🟡 Pending</SelectItem>
                        <SelectItem value="resolved">🟣 Resolved</SelectItem>
                        <SelectItem value="closed">⚫ Closed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1.5 block">Assigned agent</label>
                    <Select value={assigneeSelect} onValueChange={onAssigneeChange}>
                      <SelectTrigger className="h-9 rounded-lg"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unassigned">Unassigned</SelectItem>
                        <SelectItem value="Aarav Mehta">Aarav Mehta</SelectItem>
                        <SelectItem value="Priya Sharma">Priya Sharma</SelectItem>
                        <SelectItem value="Rahul Verma">Rahul Verma</SelectItem>
                        <SelectItem value="Sara Khan">Sara Khan</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Tags */}
                <div className="px-5 py-4 space-y-2.5 border-b border-border">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70 mb-1 flex items-center gap-1.5">
                    <Tag className="w-3 h-3" /> Tags
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {tags.length === 0 && <p className="text-xs text-muted-foreground/70 italic">No tags yet</p>}
                    {tags.map((t) => (
                      <span key={t} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-accent text-accent-foreground text-xs font-medium">
                        #{t}
                        <button onClick={() => removeTag(t)} className="hover:text-rose-500" aria-label={`Remove ${t}`}>
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-1.5">
                    <Input
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
                      placeholder="Add tag…"
                      className="h-8 text-xs rounded-lg bg-muted/60 border-transparent"
                    />
                    <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" onClick={addTag} disabled={!tagInput.trim()}>
                      <Plus className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Internal notes */}
                <div className="px-5 py-4 space-y-2.5 border-b border-border">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70 mb-1 flex items-center gap-1.5">
                    <StickyNote className="w-3 h-3" /> Internal notes
                  </h3>
                  <Textarea
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Add an internal note (only visible to your team)…"
                    rows={2}
                    className="text-xs resize-none rounded-lg bg-muted/60 border-transparent"
                  />
                  <div className="flex justify-end">
                    <Button size="sm" className="h-7 text-xs rounded-lg" onClick={addNote} disabled={!noteInput.trim()}>
                      <Plus className="w-3 h-3 mr-1" /> Save note
                    </Button>
                  </div>
                  <div className="space-y-2 mt-2 max-h-44 overflow-y-auto scroll-thin">
                    <AnimatePresence initial={false}>
                      {notes.map((n) => (
                        <motion.div
                          key={n.id}
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="rounded-lg bg-muted/60 px-3 py-2 group"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs leading-relaxed flex-1">{n.body}</p>
                            <button
                              onClick={() => deleteNote(n.id)}
                              className="text-muted-foreground hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                              aria-label="Delete note"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                          <p className="text-[10px] text-muted-foreground mt-1">
                            {n.author} · {timeAgo(n.createdAt)} ago
                          </p>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                    {notes.length === 0 && (
                      <p className="text-xs text-muted-foreground/70 italic text-center py-2">No notes yet</p>
                    )}
                  </div>
                </div>

                {/* Timeline */}
                <div className="px-5 py-4 space-y-3 border-b border-border">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70 mb-1 flex items-center gap-1.5">
                    <Calendar className="w-3 h-3" /> Conversation timeline
                  </h3>
                  <div className="relative pl-4">
                    <div className="absolute left-[5px] top-1 bottom-1 w-px bg-border" />
                    {timeline.map((ev) => (
                      <div key={ev.id} className="relative pb-3 last:pb-0">
                        <span className={cn(
                          "absolute -left-[14px] top-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-card",
                          ev.tone === "emerald" && "bg-emerald-500",
                          ev.tone === "teal" && "bg-teal-500",
                          ev.tone === "amber" && "bg-amber-500",
                          ev.tone === "rose" && "bg-rose-500",
                          ev.tone === "zinc" && "bg-zinc-500"
                        )} />
                        <p className="text-xs leading-snug">{ev.label}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">{ev.time}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="px-5 py-4 space-y-2">
                  <Button className="w-full rounded-lg" variant="default" onClick={createTicket}>
                    <Ticket className="w-4 h-4 mr-2" /> Create ticket from chat
                  </Button>
                  <Button className="w-full rounded-lg" variant="outline" onClick={() => setView("contacts")}>
                    <ExternalLink className="w-4 h-4 mr-2" /> Open contact
                  </Button>
                </div>
              </div>
            </div>
          ) : loadingThread ? (
            <div className="p-5 space-y-4">
              <div className="flex flex-col items-center">
                <Skeleton className="w-16 h-16 rounded-full" />
                <Skeleton className="h-4 w-24 mt-3" />
                <Skeleton className="h-3 w-32 mt-1.5" />
              </div>
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-16 w-full rounded-lg" />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full px-6 text-center text-muted-foreground">
              <UserCircle2 className="w-10 h-10 mb-2 opacity-50" />
              <p className="text-sm">Select a conversation to view contact details</p>
            </div>
          )}
        </aside>
      </div>
    </TooltipProvider>
  );
}

/* ============================================================ *
 * Subcomponents
 * ============================================================ */

function ChatRow({ chat, active, onClick, onPin }: {
  chat: ChatSummary;
  active: boolean;
  onClick: () => void;
  onPin: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
    >
      <button
        onClick={onClick}
        className={cn(
          "w-full text-left px-3 py-2.5 flex items-center gap-3 transition-colors relative group",
          active ? "bg-accent" : "hover:bg-accent/50"
        )}
      >
        {active && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 rounded-r-full bg-primary" />}
        <ChatAvatar name={chat.contactName} color={chat.avatarColor} size={44} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold truncate">{chat.contactName}</span>
            <span className="text-[10px] text-muted-foreground shrink-0">{timeAgo(chat.lastMessageAt)}</span>
          </div>
          <div className="flex items-center justify-between gap-2 mt-0.5">
            <span className="text-xs text-muted-foreground truncate flex-1">
              {chat.lastMessage || <span className="italic opacity-60">No messages</span>}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {chat.assignedAgent && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="hidden sm:inline-flex items-center gap-0.5 text-[10px] text-muted-foreground bg-muted/60 px-1.5 py-0.5 rounded-md">
                      <AtSign className="w-2.5 h-2.5" />
                      {chat.assignedAgent.split(" ")[0]}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>Assigned to {chat.assignedAgent}</TooltipContent>
                </Tooltip>
              )}
              {chat.pinned && <Pin className="w-3 h-3 text-primary fill-primary" />}
              {chat.unread > 0 && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                  {chat.unread > 9 ? "9+" : chat.unread}
                </span>
              )}
            </div>
          </div>
        </div>
      </button>
    </motion.div>
  );
}

function DateSeparator({ iso }: { iso: string }) {
  return (
    <div className="flex items-center justify-center my-4">
      <span className="text-[11px] font-medium text-muted-foreground bg-muted/80 backdrop-blur-sm px-3 py-1 rounded-full shadow-sm">
        {dateLabel(iso)}
      </span>
    </div>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const outbound = message.direction === "outbound";
  const failed = message.status === "failed";

  return (
    <motion.div
      initial={{ opacity: 0, y: 6, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={cn("flex mt-1.5", outbound ? "justify-end" : "justify-start")}
    >
      <div
        className={cn(
          "max-w-[78%] sm:max-w-[68%] px-3 py-2 rounded-2xl shadow-sm relative",
          outbound
            ? "bg-emerald-500/90 text-white rounded-tr-md"
            : "bg-muted text-foreground rounded-tl-md",
          failed && "bg-rose-500/90 text-white"
        )}
      >
        {/* Tail */}
        <span
          className={cn(
            "absolute top-0 w-3 h-3 overflow-hidden",
            outbound ? "-right-1.5" : "-left-1.5"
          )}
          aria-hidden
        >
          <span
            className={cn(
              "absolute top-0 w-3 h-3 rotate-45",
              outbound ? "right-0 bg-emerald-500/90" : "left-0 bg-muted"
            )}
          />
        </span>

        {/* Body */}
        <div className="text-sm leading-relaxed whitespace-pre-wrap break-words">
          {renderWhatsAppText(message.body)}
        </div>

        {/* Footer: time + receipt */}
        <div className={cn("flex items-center gap-1 mt-0.5 -mb-0.5 justify-end", outbound ? "text-white/80" : "text-muted-foreground")}>
          {failed && <AlertTriangle className="w-3 h-3 mr-0.5" />}
          <span className="text-[10px]">{clockTime(message.createdAt)}</span>
          {outbound && !failed && <Receipt status={message.status} />}
        </div>
      </div>
    </motion.div>
  );
}

function InfoRow({ icon: Icon, label, value, mono }: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-7 h-7 rounded-md bg-muted/70 grid place-items-center shrink-0">
        <Icon className="w-3.5 h-3.5 text-muted-foreground" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</div>
        <div className={cn("text-xs truncate", mono && "font-mono")}>{value}</div>
      </div>
    </div>
  );
}

function EmptyThread() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center px-6 bg-background">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="relative"
      >
        <div className="absolute inset-0 blur-3xl opacity-30 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full" />
        <div className="relative w-20 h-20 rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 grid place-items-center shadow-xl">
          <MessageSquare className="w-9 h-9 text-white" />
        </div>
      </motion.div>
      <h2 className="mt-6 text-lg font-semibold">Select a conversation</h2>
      <p className="mt-1.5 text-sm text-muted-foreground max-w-xs">
        Pick a chat from the left to start messaging. Your inbox shows all WhatsApp conversations across connected numbers.
      </p>
      <div className="mt-5 flex items-center gap-2 text-xs text-muted-foreground">
        <kbd className="px-1.5 py-0.5 rounded border border-border bg-muted font-mono">↑</kbd>
        <kbd className="px-1.5 py-0.5 rounded border border-border bg-muted font-mono">↓</kbd>
        <span>to navigate ·</span>
        <kbd className="px-1.5 py-0.5 rounded border border-border bg-muted font-mono">Enter</kbd>
        <span>to open</span>
      </div>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="p-3 space-y-2">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-2 py-2">
          <Skeleton className="w-11 h-11 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <div className="flex justify-between">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-2.5 w-8" />
            </div>
            <Skeleton className="h-2.5 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ThreadSkeleton() {
  return (
    <div className="max-w-3xl mx-auto space-y-2 py-4">
      <div className="flex justify-center mb-4"><Skeleton className="h-5 w-16 rounded-full" /></div>
      <div className="flex justify-start"><Skeleton className="h-12 w-64 rounded-2xl rounded-tl-md" /></div>
      <div className="flex justify-end"><Skeleton className="h-10 w-48 rounded-2xl rounded-tr-md" /></div>
      <div className="flex justify-start"><Skeleton className="h-16 w-72 rounded-2xl rounded-tl-md" /></div>
      <div className="flex justify-end"><Skeleton className="h-12 w-56 rounded-2xl rounded-tr-md" /></div>
      <div className="flex justify-start"><Skeleton className="h-10 w-40 rounded-2xl rounded-tl-md" /></div>
    </div>
  );
}

/* ============================================================ *
 * Seed helpers for notes / tags / timeline (local)
 * ============================================================ */

function deriveTags(chat: ChatDetail): string[] {
  const h = chat.id.charCodeAt(0);
  const pool = ["vip", "lead", "support", "billing", "feedback", "onboarding", "escalated", "returning"];
  const n = 1 + (h % 3);
  const out: string[] = [];
  for (let i = 0; i < n; i++) out.push(pool[(h + i * 3) % pool.length]);
  return Array.from(new Set(out));
}

function deriveNotes(chat: ChatDetail): Note[] {
  if (chat.messages.length === 0) return [];
  const first = chat.messages[0];
  const author = chat.assignedAgent ?? "Aarav Mehta";
  return [
    {
      id: `seed_note_${chat.id}`,
      body: `Conversation started by ${chat.contactName}. First message received ${timeAgo(first.createdAt)} ago. Follow up if no response in 24h.`,
      author,
      createdAt: first.createdAt,
    },
  ];
}

function buildTimeline(chat: ChatDetail): TimelineEvent[] {
  const events: TimelineEvent[] = [];
  if (chat.messages.length > 0) {
    const first = chat.messages[0];
    events.push({
      id: "tl_first",
      icon: MessageSquare,
      label: `First message from ${chat.contactName}`,
      time: `${dateLabel(first.createdAt)} · ${clockTime(first.createdAt)}`,
      tone: "emerald",
    });
  }
  if (chat.assignedAgent) {
    events.push({
      id: "tl_assign",
      icon: UserCircle2,
      label: `Assigned to ${chat.assignedAgent}`,
      time: timeAgo(chat.messages[0]?.createdAt) + " ago",
      tone: "teal",
    });
  }
  if (chat.pinned) {
    events.push({
      id: "tl_pin",
      icon: Pin,
      label: "Conversation pinned",
      time: "recently",
      tone: "amber",
    });
  }
  // Status milestone
  events.push({
    id: "tl_status",
    icon: CircleDot,
    label: `Status: ${STATUS_STYLES[chat.status].label}`,
    time: "current",
    tone: chat.status === "open" ? "emerald" : chat.status === "pending" ? "amber" : chat.status === "resolved" ? "teal" : "zinc",
  });
  return events;
}
