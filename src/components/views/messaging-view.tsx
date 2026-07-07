"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bold, Italic, Strikethrough, Code2, Smile, Paperclip, Image as ImageIcon,
  Video, FileText, Music, CornerDownLeft, Send, Clock, Calendar, Repeat,
  Phone, BatteryFull, Wifi, SignalHigh, CheckCheck, X, Users,
  AlertTriangle, CheckCircle2, ChevronLeft, MoreVertical, Mic,
  Wand2, Sparkles, Mail, Building2, CalendarClock, Hash, User, Moon, Sun,
  type LucideIcon,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Slider } from "@/components/ui/slider";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip, TooltipTrigger, TooltipContent, TooltipProvider,
} from "@/components/ui/tooltip";
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { useApp } from "@/lib/store";
import { toast } from "sonner";

// ----------------- Types -----------------

type RecipientStatus = "valid" | "invalid" | "duplicate" | "opt-out";

interface Recipient {
  name: string;
  phone: string;
  email?: string;
  company?: string;
}

interface ValidatedRecipient extends Recipient {
  status: RecipientStatus;
  normalizedPhone: string;
}

type SendMode = "instant" | "scheduled" | "recurring";
type AttachmentType = "image" | "video" | "document" | "audio";
interface Attachment {
  type: AttachmentType;
  name: string;
}

// ----------------- Constants -----------------

const EMOJIS = [
  "😀","😁","😂","🤣","😊","😍","😘","😉","🙂","🤗",
  "🤔","😐","😎","😢","😭","😡","👍","👎","👏","🙏",
  "💪","❤️","🔥","✨","🎉","🎁","🌟","⭐","💯","✅",
  "❌","⚠️","📞","📱","💬","📅","⏰","🚀","💼","📈",
  "📊","🛒","💰","🏷️","🤝","🎊","🪔","🥳","🎯","💎",
];

const SAMPLE_CSV = `Name,Phone,Email,Company
Vikram Patel,919876543210,vikram@pateltech.in,Patel Tech
Priya Sharma,919812345678,priya@blume.co,Blume Ventures
Arjun Reddy,+918812345678,arjun@redfins.io,Redfins
Riya Mehta,919765432100,riya@mehta.in,Mehta Group
Karan Kapoor,919876543210,karan@kapoorco.in,Kapoor & Co
Ananya Iyer,12345,ananya@iyer.in,Iyer Studios`;

const SAMPLE_MESSAGE = `*Hello {{name}}!* 👋

This is _FlowWA_ — your ~old~ new favourite WhatsApp automation platform.

Our *Diwali Mega Sale* is now LIVE! 🎉 Use code \`DIWALI25\` for 25% off across all plans.

Offer valid till {{date}}. No code needed — just reply YES to claim.

— Team FlowWA`;

const VARIABLES: { token: string; label: string; icon: LucideIcon }[] = [
  { token: "{{name}}", label: "Name", icon: User },
  { token: "{{phone}}", label: "Phone", icon: Hash },
  { token: "{{email}}", label: "Email", icon: Mail },
  { token: "{{company}}", label: "Company", icon: Building2 },
  { token: "{{date}}", label: "Date", icon: Calendar },
  { token: "{{time}}", label: "Time", icon: Clock },
];

const STATUS_STYLES: Record<RecipientStatus, { label: string; cls: string }> = {
  valid: { label: "Valid", cls: "bg-emerald-500/15 text-emerald-500 border-emerald-500/20" },
  invalid: { label: "Invalid", cls: "bg-rose-500/15 text-rose-500 border-rose-500/20" },
  duplicate: { label: "Duplicate", cls: "bg-amber-500/15 text-amber-500 border-amber-500/20" },
  "opt-out": { label: "Opt-out", cls: "bg-zinc-500/15 text-zinc-400 border-zinc-500/20" },
};

const ATTACHMENT_OPTIONS: { type: AttachmentType; label: string; icon: LucideIcon }[] = [
  { type: "image", label: "Image", icon: ImageIcon },
  { type: "video", label: "Video", icon: Video },
  { type: "document", label: "Document", icon: FileText },
  { type: "audio", label: "Audio", icon: Music },
];

// ----------------- Helpers -----------------

function cleanPhone(p: string): string {
  return (p || "").replace(/[\s\-()]/g, "");
}

function isValidPhone(p: string): boolean {
  const c = cleanPhone(p);
  return /^\+?\d{10,15}$/.test(c);
}

function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h) + s.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

// Simulated opt-out: ~7% of valid phones
function isOptOut(p: string): boolean {
  return hashStr(cleanPhone(p) || p) % 100 < 7;
}

function parsePaste(input: string): Recipient[] {
  return input
    .split(/[,\n;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((phone, i) => ({ name: `Recipient ${i + 1}`, phone }));
}

function parseCsv(input: string): Recipient[] {
  const lines = input.split(/\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const rows: Recipient[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split(",").map((c) => c.trim());
    const r: Recipient = { name: "", phone: "" };
    headers.forEach((h, idx) => {
      const v = cells[idx] ?? "";
      if (h === "name") r.name = v;
      else if (h === "phone") r.phone = v;
      else if (h === "email") r.email = v;
      else if (h === "company") r.company = v;
    });
    if (r.name || r.phone) rows.push(r);
  }
  return rows;
}

function buildValidation(recipients: Recipient[]): ValidatedRecipient[] {
  const seen = new Set<string>();
  return recipients.map((r) => {
    const phone = cleanPhone(r.phone);
    let status: RecipientStatus = "valid";
    if (!phone || !isValidPhone(r.phone)) {
      status = "invalid";
    } else if (seen.has(phone)) {
      status = "duplicate";
    } else if (isOptOut(r.phone)) {
      status = "opt-out";
      seen.add(phone);
    } else {
      status = "valid";
      seen.add(phone);
    }
    return { ...r, status, normalizedPhone: phone };
  });
}

function interpolate(msg: string, r: Recipient): string {
  const now = new Date();
  const date = now.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const time = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
  return msg
    .replace(/\{\{name\}\}/g, r.name || "there")
    .replace(/\{\{phone\}\}/g, r.phone || "")
    .replace(/\{\{email\}\}/g, r.email || "—")
    .replace(/\{\{company\}\}/g, r.company || "—")
    .replace(/\{\{date\}\}/g, date)
    .replace(/\{\{time\}\}/g, time);
}

// Parses WhatsApp markdown (*bold*, _italic_, ~strike~, `mono`) into styled spans.
function renderWhatsAppText(text: string): React.ReactNode[] {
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
      result.push(<code key={k++} className="font-mono bg-black/25 px-1 py-0.5 rounded text-[0.85em]">{inner}</code>);
    }
    lastIdx = m.index + token.length;
  }
  if (lastIdx < text.length) {
    result.push(<React.Fragment key={k++}>{text.slice(lastIdx)}</React.Fragment>);
  }
  return result;
}

function initials(name: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function sampleAttachmentName(type: AttachmentType): string {
  switch (type) {
    case "image": return "offer-banner.jpg";
    case "video": return "promo-clip.mp4";
    case "document": return "catalogue-2025.pdf";
    case "audio": return "voice-note.m4a";
  }
}

// ----------------- Main component -----------------

export function MessagingView() {
  const { setView } = useApp();

  // Recipients
  const [recipientMode, setRecipientMode] = React.useState<"paste" | "csv">("csv");
  const [pasteInput, setPasteInput] = React.useState("");
  const [csvInput, setCsvInput] = React.useState(SAMPLE_CSV);

  // Message
  const [message, setMessage] = React.useState(SAMPLE_MESSAGE);
  const [attachment, setAttachment] = React.useState<Attachment | null>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);

  // Send options
  const [sendMode, setSendMode] = React.useState<SendMode>("instant");
  const [delayMin, setDelayMin] = React.useState(2000);
  const [delayMax, setDelayMax] = React.useState(5000);
  const [scheduleAt, setScheduleAt] = React.useState("");
  const [recurringFreq, setRecurringFreq] = React.useState<"daily" | "weekly" | "monthly">("daily");
  const [recurringTime, setRecurringTime] = React.useState("09:00");
  const [campaignName, setCampaignName] = React.useState("Diwali Mega Sale Blast");

  // Preview
  const [previewDark, setPreviewDark] = React.useState(true);

  // Sending
  const [sending, setSending] = React.useState(false);

  // Derived state
  const parsedRecipients = React.useMemo(
    () => (recipientMode === "paste" ? parsePaste(pasteInput) : parseCsv(csvInput)),
    [recipientMode, pasteInput, csvInput],
  );
  const validated = React.useMemo(() => buildValidation(parsedRecipients), [parsedRecipients]);
  const counts = React.useMemo(() => ({
    total: validated.length,
    valid: validated.filter((r) => r.status === "valid").length,
    invalid: validated.filter((r) => r.status === "invalid").length,
    duplicate: validated.filter((r) => r.status === "duplicate").length,
    optOut: validated.filter((r) => r.status === "opt-out").length,
  }), [validated]);

  const firstValid = React.useMemo(
    () => validated.find((r) => r.status === "valid") ?? null,
    [validated],
  );

  const previewRecipient: Recipient = firstValid ?? {
    name: "Vikram Patel",
    phone: "919876543210",
    email: "vikram@pateltech.in",
    company: "Patel Tech",
  };

  const interpolatedMessage = React.useMemo(
    () => (message ? interpolate(message, previewRecipient) : ""),
    [message, previewRecipient],
  );

  const blockingWarnings: string[] = [];
  if (counts.valid === 0) blockingWarnings.push("No valid recipients to send to.");
  if (!message.trim()) blockingWarnings.push("Message body is empty.");
  if (sendMode === "scheduled" && !scheduleAt) blockingWarnings.push("Schedule date and time are required.");
  if (sendMode === "recurring" && !recurringTime) blockingWarnings.push("Recurring time is required.");

  const canSend = blockingWarnings.length === 0 && !sending;

  // Insert helpers
  function insertFormat(before: string, after: string, placeholder: string) {
    const ta = textareaRef.current;
    if (!ta) {
      setMessage((m) => m + before + placeholder + after);
      return;
    }
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = message.slice(start, end) || placeholder;
    const newText = message.slice(0, start) + before + selected + after + message.slice(end);
    setMessage(newText);
    requestAnimationFrame(() => {
      ta.focus();
      const s = start + before.length;
      ta.setSelectionRange(s, s + selected.length);
    });
  }

  function insertAtCursor(text: string) {
    const ta = textareaRef.current;
    if (!ta) {
      setMessage((m) => m + text);
      return;
    }
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const newText = message.slice(0, start) + text + message.slice(end);
    setMessage(newText);
    requestAnimationFrame(() => {
      ta.focus();
      const pos = start + text.length;
      ta.setSelectionRange(pos, pos);
    });
  }

  function loadSample() {
    setRecipientMode("csv");
    setCsvInput(SAMPLE_CSV);
    setMessage(SAMPLE_MESSAGE);
    setCampaignName("Diwali Mega Sale Blast");
    setSendMode("instant");
    setDelayMin(2000);
    setDelayMax(5000);
    toast.success("Sample loaded", { description: "Recipients, message and settings populated." });
  }

  function resetAll() {
    setPasteInput("");
    setCsvInput("");
    setMessage("");
    setAttachment(null);
    setCampaignName("");
    setScheduleAt("");
    toast.info("Composer reset");
  }

  async function handleSend() {
    if (!canSend) return;
    setSending(true);
    try {
      const recipients = validated
        .filter((r) => r.status === "valid")
        .map(({ name, phone, email, company }) => ({ name, phone, email, company }));
      const body: Record<string, unknown> = {
        name: campaignName.trim() || "Untitled Campaign",
        message,
        recipients,
        delayMin,
        delayMax,
      };
      if (sendMode === "scheduled") body.schedule = scheduleAt;
      if (sendMode === "recurring") body.recurring = `${recurringFreq}:${recurringTime}`;
      if (attachment) {
        body.mediaType = attachment.type;
        body.mediaUrl = "#";
      }
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to create campaign");
      }
      await res.json();
      toast.success("Campaign started", {
        description: `Sending to ${recipients.length} valid recipient${recipients.length === 1 ? "" : "s"}.`,
        action: { label: "View monitoring", onClick: () => setView("campaigns") },
      });
      setView("campaigns");
    } catch (e) {
      toast.error("Failed to start campaign", {
        description: e instanceof Error ? e.message : "Unknown error",
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <TooltipProvider delayDuration={200}>
      <div className="h-full overflow-y-auto scroll-thin">
        <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-6"
          >
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <Badge className="bg-primary/15 text-primary border-primary/20 hover:bg-primary/15">
                  <Sparkles className="w-3 h-3 mr-1" /> Bulk Messaging
                </Badge>
              </div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Compose a broadcast</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Craft a personalized WhatsApp message, preview it live, and ship to thousands.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={resetAll}>
                <X className="w-4 h-4 mr-1.5" /> Reset
              </Button>
              <Button variant="outline" size="sm" onClick={loadSample}>
                <Wand2 className="w-4 h-4 mr-1.5" /> Load sample
              </Button>
            </div>
          </motion.div>

          <div className="grid lg:grid-cols-[1fr_380px] gap-6 items-start">
            {/* LEFT column */}
            <div className="space-y-6 min-w-0">
              <RecipientsPanel
                mode={recipientMode}
                setMode={setRecipientMode}
                pasteInput={pasteInput}
                setPasteInput={setPasteInput}
                csvInput={csvInput}
                setCsvInput={setCsvInput}
                validated={validated}
                counts={counts}
              />
              <MessageComposer
                message={message}
                setMessage={setMessage}
                textareaRef={textareaRef}
                insertFormat={insertFormat}
                insertAtCursor={insertAtCursor}
                attachment={attachment}
                setAttachment={setAttachment}
              />
              <SendOptions
                sendMode={sendMode}
                setSendMode={setSendMode}
                delayMin={delayMin}
                setDelayMin={setDelayMin}
                delayMax={delayMax}
                setDelayMax={setDelayMax}
                scheduleAt={scheduleAt}
                setScheduleAt={setScheduleAt}
                recurringFreq={recurringFreq}
                setRecurringFreq={setRecurringFreq}
                recurringTime={recurringTime}
                setRecurringTime={setRecurringTime}
                campaignName={campaignName}
                setCampaignName={setCampaignName}
              />
              <ValidationSummary
                counts={counts}
                canSend={canSend}
                warnings={blockingWarnings}
                sendMode={sendMode}
                delayMin={delayMin}
                delayMax={delayMax}
                scheduleAt={scheduleAt}
                recurringFreq={recurringFreq}
                recurringTime={recurringTime}
              />
              <div className="flex items-center justify-end gap-3 pb-4">
                <Button variant="ghost" onClick={() => toast.info("Draft saved locally")}>
                  Save draft
                </Button>
                <Button
                  size="lg"
                  disabled={!canSend}
                  onClick={handleSend}
                  className="min-w-[200px] bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/20 disabled:opacity-50 disabled:shadow-none"
                >
                  {sending ? (
                    <>
                      <span className="w-4 h-4 mr-2 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                      Starting…
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      {sendMode === "instant" ? "Start campaign" : sendMode === "scheduled" ? "Schedule campaign" : "Schedule recurring"}
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* RIGHT column — phone preview */}
            <div className="lg:sticky lg:top-6">
              <PhonePreview
                message={interpolatedMessage}
                rawMessage={message}
                recipientName={previewRecipient.name}
                attachment={attachment}
                previewDark={previewDark}
                setPreviewDark={setPreviewDark}
              />
            </div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}

// ----------------- Shared sub-components -----------------

function PanelCard({
  title, subtitle, icon: Icon, children, action,
}: {
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <Card className="rounded-xl border-border/60 shadow-sm">
      <div className="flex items-start justify-between gap-3 p-5 pb-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0">
            <Icon className="w-[18px] h-[18px]" />
          </div>
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold leading-tight">{title}</h3>
            {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="px-5 pb-5">{children}</div>
    </Card>
  );
}

function CountPill({ label, value, tone }: {
  label: string; value: number; tone: "zinc" | "emerald" | "amber" | "rose";
}) {
  const tones = {
    zinc: "bg-zinc-500/10 text-zinc-400",
    emerald: "bg-emerald-500/10 text-emerald-500",
    amber: "bg-amber-500/10 text-amber-500",
    rose: "bg-rose-500/10 text-rose-500",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold", tones[tone])}>
      {label} <span className="tabular-nums">{value}</span>
    </span>
  );
}

function ToolbarButton({ icon: Icon, label, onClick }: {
  icon: LucideIcon; label: string; onClick: () => void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          className="w-8 h-8 grid place-items-center rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
          aria-label={label}
        >
          <Icon className="w-[18px] h-[18px]" />
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

// ----------------- Recipients panel -----------------

function RecipientsPanel(props: {
  mode: "paste" | "csv";
  setMode: (m: "paste" | "csv") => void;
  pasteInput: string;
  setPasteInput: (s: string) => void;
  csvInput: string;
  setCsvInput: (s: string) => void;
  validated: ValidatedRecipient[];
  counts: { total: number; valid: number; invalid: number; duplicate: number; optOut: number };
}) {
  const { mode, setMode, pasteInput, setPasteInput, csvInput, setCsvInput, validated, counts } = props;
  return (
    <PanelCard
      title="Recipients"
      subtitle="Paste phone numbers or import a CSV list."
      icon={Users}
      action={
        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          <CountPill label="Total" value={counts.total} tone="zinc" />
          <CountPill label="Valid" value={counts.valid} tone="emerald" />
          <CountPill label="Dup" value={counts.duplicate} tone="amber" />
          <CountPill label="Bad" value={counts.invalid} tone="rose" />
        </div>
      }
    >
      <Tabs value={mode} onValueChange={(v) => setMode(v as "paste" | "csv")}>
        <TabsList className="mb-3">
          <TabsTrigger value="paste">Paste numbers</TabsTrigger>
          <TabsTrigger value="csv">CSV</TabsTrigger>
        </TabsList>
        <TabsContent value="paste" className="mt-0">
          <Textarea
            value={pasteInput}
            onChange={(e) => setPasteInput(e.target.value)}
            placeholder={"919999999999,918888888888\n917777777777"}
            className="min-h-[100px] font-mono text-xs"
          />
          <p className="text-[11px] text-muted-foreground mt-2">
            Comma or newline separated. Each entry yields a "Recipient N" placeholder name.
          </p>
        </TabsContent>
        <TabsContent value="csv" className="mt-0">
          <Textarea
            value={csvInput}
            onChange={(e) => setCsvInput(e.target.value)}
            placeholder={"Name,Phone,Email,Company\nVikram Patel,919876543210,vikram@example.com,Acme"}
            className="min-h-[120px] font-mono text-xs"
          />
          <p className="text-[11px] text-muted-foreground mt-2">
            Header row required:{" "}
            <code className="font-mono px-1 py-0.5 rounded bg-muted">Name,Phone,Email,Company</code>.
          </p>
        </TabsContent>
      </Tabs>

      {validated.length > 0 && (
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-muted-foreground">Parsed preview</span>
            <span className="text-[11px] text-muted-foreground tabular-nums">{validated.length} rows</span>
          </div>
          <div className="rounded-lg border border-border/60 max-h-48 overflow-y-auto scroll-thin divide-y divide-border/40">
            {validated.map((r, i) => (
              <RecipientRow key={`${r.normalizedPhone || r.phone}-${i}`} r={r} />
            ))}
          </div>
        </div>
      )}
    </PanelCard>
  );
}

function RecipientRow({ r }: { r: ValidatedRecipient }) {
  const s = STATUS_STYLES[r.status];
  return (
    <div className="flex items-center gap-3 px-3 py-2 hover:bg-accent/40 transition-colors">
      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-emerald-500/80 to-teal-600/80 grid place-items-center text-white text-[10px] font-semibold shrink-0">
        {initials(r.name || r.normalizedPhone || "?")}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium truncate">{r.name || "Unnamed"}</div>
        <div className="text-[11px] text-muted-foreground truncate font-mono">{r.phone || "—"}</div>
      </div>
      <span className={cn("text-[10px] px-1.5 py-0.5 rounded-md border font-medium shrink-0", s.cls)}>
        {s.label}
      </span>
    </div>
  );
}

// ----------------- Message composer -----------------

function MessageComposer(props: {
  message: string;
  setMessage: (s: string) => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  insertFormat: (b: string, a: string, p: string) => void;
  insertAtCursor: (s: string) => void;
  attachment: Attachment | null;
  setAttachment: (a: Attachment | null) => void;
}) {
  const { message, setMessage, textareaRef, insertFormat, insertAtCursor, attachment, setAttachment } = props;
  const [emojiOpen, setEmojiOpen] = React.useState(false);

  const tools = [
    { icon: Bold, label: "Bold", onClick: () => insertFormat("*", "*", "bold text") },
    { icon: Italic, label: "Italic", onClick: () => insertFormat("_", "_", "italic text") },
    { icon: Strikethrough, label: "Strike", onClick: () => insertFormat("~", "~", "strike text") },
    { icon: Code2, label: "Monospace", onClick: () => insertFormat("`", "`", "code") },
    { icon: CornerDownLeft, label: "Line break", onClick: () => insertAtCursor("\n") },
  ];

  return (
    <PanelCard
      title="Message"
      subtitle="Compose with WhatsApp markdown. Insert variables for personalization."
      icon={Sparkles}
      action={<span className="text-[11px] text-muted-foreground tabular-nums">{message.length} chars</span>}
    >
      {/* Toolbar */}
      <div className="flex items-center gap-0.5 flex-wrap p-1.5 rounded-lg border border-border/60 bg-muted/30 mb-2">
        {tools.map((t, i) => (
          <ToolbarButton key={i} icon={t.icon} label={t.label} onClick={t.onClick} />
        ))}
        <Separator orientation="vertical" className="h-6 mx-1" />
        <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="w-8 h-8 grid place-items-center rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Insert emoji"
            >
              <Smile className="w-[18px] h-[18px]" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-[290px] p-2" align="start">
            <div className="text-[11px] font-medium text-muted-foreground px-1 pb-1.5">Frequently used</div>
            <div className="grid grid-cols-10 gap-0.5 max-h-52 overflow-y-auto scroll-thin">
              {EMOJIS.map((e, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => { insertAtCursor(e); setEmojiOpen(false); }}
                  className="w-7 h-7 grid place-items-center rounded hover:bg-accent text-base transition-colors"
                >
                  {e}
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={cn(
                "w-8 h-8 grid place-items-center rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors",
                attachment && "bg-primary/10 text-primary",
              )}
              aria-label="Attach media"
            >
              <Paperclip className="w-[18px] h-[18px]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {ATTACHMENT_OPTIONS.map((opt) => (
              <DropdownMenuItem key={opt.type} onClick={() => setAttachment({ type: opt.type, name: sampleAttachmentName(opt.type) })}>
                <opt.icon className="w-4 h-4 mr-2" /> {opt.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Textarea */}
      <Textarea
        ref={textareaRef}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Type your message… Use *bold*, _italic_, ~strike~, `code` and {{variables}}."
        className="min-h-[180px] resize-y leading-relaxed"
      />

      {/* Attachment chip */}
      <AnimatePresence initial={false}>
        {attachment && (
          <motion.div
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: "auto", marginTop: 8 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            className="overflow-hidden"
          >
            <div className="flex items-center gap-3 p-2.5 rounded-lg border border-border/60 bg-muted/40">
              <div className="w-9 h-9 rounded-md bg-primary/10 text-primary grid place-items-center shrink-0">
                {(() => {
                  const opt = ATTACHMENT_OPTIONS.find((o) => o.type === attachment.type)!;
                  const Icon = opt.icon;
                  return <Icon className="w-[18px] h-[18px]" />;
                })()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{attachment.name}</div>
                <div className="text-[11px] text-muted-foreground capitalize">{attachment.type} attachment · UI preview</div>
              </div>
              <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => setAttachment(null)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Variables */}
      <div className="mt-3">
        <div className="text-[11px] font-medium text-muted-foreground mb-1.5">Insert variable</div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {VARIABLES.map((v) => (
            <button
              key={v.token}
              type="button"
              onClick={() => insertAtCursor(v.token)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-border/60 bg-muted/40 hover:bg-primary/10 hover:border-primary/30 hover:text-primary text-[11px] font-mono transition-colors"
            >
              <v.icon className="w-3 h-3" />
              {v.token}
            </button>
          ))}
        </div>
      </div>
    </PanelCard>
  );
}

// ----------------- Send options -----------------

function SendOptions(props: {
  sendMode: SendMode; setSendMode: (m: SendMode) => void;
  delayMin: number; setDelayMin: (n: number) => void;
  delayMax: number; setDelayMax: (n: number) => void;
  scheduleAt: string; setScheduleAt: (s: string) => void;
  recurringFreq: "daily" | "weekly" | "monthly"; setRecurringFreq: (f: "daily" | "weekly" | "monthly") => void;
  recurringTime: string; setRecurringTime: (s: string) => void;
  campaignName: string; setCampaignName: (s: string) => void;
}) {
  const {
    sendMode, setSendMode, delayMin, setDelayMin, delayMax, setDelayMax,
    scheduleAt, setScheduleAt, recurringFreq, setRecurringFreq,
    recurringTime, setRecurringTime, campaignName, setCampaignName,
  } = props;
  return (
    <PanelCard title="Send options" subtitle="Pick a send mode and tune delivery." icon={Send}>
      <div className="space-y-4">
        <div>
          <Label className="text-xs text-muted-foreground">Send mode</Label>
          <ToggleGroup
            type="single"
            value={sendMode}
            onValueChange={(v) => { if (v) setSendMode(v as SendMode); }}
            className="grid grid-cols-3 w-full mt-1.5 gap-1 rounded-lg border border-border/60 bg-muted/30 p-1"
          >
            <ModeButton value="instant" icon={Send} label="Instant" />
            <ModeButton value="scheduled" icon={CalendarClock} label="Scheduled" />
            <ModeButton value="recurring" icon={Repeat} label="Recurring" />
          </ToggleGroup>
        </div>

        <AnimatePresence mode="wait">
          {sendMode === "instant" && (
            <motion.div
              key="instant"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="space-y-4"
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <Label className="text-xs flex items-center gap-1.5"><Clock className="w-3 h-3" /> Min delay</Label>
                  <span className="text-xs tabular-nums font-mono text-muted-foreground">{(delayMin / 1000).toFixed(1)}s</span>
                </div>
                <Slider value={[delayMin]} onValueChange={(v) => setDelayMin(v[0])} min={1000} max={10000} step={500} />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <Label className="text-xs flex items-center gap-1.5"><Clock className="w-3 h-3" /> Max delay</Label>
                  <span className="text-xs tabular-nums font-mono text-muted-foreground">{(delayMax / 1000).toFixed(1)}s</span>
                </div>
                <Slider value={[delayMax]} onValueChange={(v) => setDelayMax(v[0])} min={1000} max={10000} step={500} />
              </div>
              <p className="text-[11px] text-muted-foreground">
                Messages are sent with a random delay between min and max to look human and avoid spam filters.
              </p>
            </motion.div>
          )}
          {sendMode === "scheduled" && (
            <motion.div
              key="scheduled"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="space-y-2"
            >
              <Label className="text-xs">Schedule date &amp; time</Label>
              <Input type="datetime-local" value={scheduleAt} onChange={(e) => setScheduleAt(e.target.value)} />
              <p className="text-[11px] text-muted-foreground">The campaign will be queued and dispatched at this time.</p>
            </motion.div>
          )}
          {sendMode === "recurring" && (
            <motion.div
              key="recurring"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="space-y-2"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Frequency</Label>
                  <Select value={recurringFreq} onValueChange={(v) => setRecurringFreq(v as "daily" | "weekly" | "monthly")}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Time</Label>
                  <Input type="time" value={recurringTime} onChange={(e) => setRecurringTime(e.target.value)} className="mt-1" />
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground">Recipients will be re-messaged on this schedule.</p>
            </motion.div>
          )}
        </AnimatePresence>

        <Separator />

        <div>
          <Label className="text-xs">Campaign name</Label>
          <Input
            value={campaignName}
            onChange={(e) => setCampaignName(e.target.value)}
            placeholder="e.g. Diwali Mega Sale Blast"
            className="mt-1"
          />
        </div>
      </div>
    </PanelCard>
  );
}

function ModeButton({ value, icon: Icon, label }: { value: string; icon: LucideIcon; label: string }) {
  return (
    <ToggleGroupItem
      value={value}
      aria-label={label}
      className="flex-col h-auto py-2 gap-1 rounded-md border-0 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:shadow-sm text-xs font-medium"
    >
      <Icon className="w-4 h-4" />
      {label}
    </ToggleGroupItem>
  );
}

// ----------------- Validation summary -----------------

function ValidationSummary(props: {
  counts: { total: number; valid: number; invalid: number; duplicate: number; optOut: number };
  canSend: boolean;
  warnings: string[];
  sendMode: SendMode;
  delayMin: number; delayMax: number;
  scheduleAt: string;
  recurringFreq: string; recurringTime: string;
}) {
  const { counts, canSend, warnings, sendMode, delayMin, delayMax, scheduleAt, recurringFreq, recurringTime } = props;
  return (
    <Card
      className={cn(
        "rounded-xl p-5 border shadow-sm",
        canSend ? "border-emerald-500/30 bg-emerald-500/[0.06]" : "border-amber-500/30 bg-amber-500/[0.05]",
      )}
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "w-9 h-9 rounded-lg grid place-items-center shrink-0",
            canSend ? "bg-emerald-500/15 text-emerald-500" : "bg-amber-500/15 text-amber-500",
          )}
        >
          {canSend ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
        </div>
        <div className="flex-1 min-w-0">
          {canSend ? (
            <>
              <div className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                Ready to send to {counts.valid} valid recipient{counts.valid === 1 ? "" : "s"}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                {sendMode === "instant" && `Instant send · ${(delayMin / 1000).toFixed(1)}s–${(delayMax / 1000).toFixed(1)}s delay between messages.`}
                {sendMode === "scheduled" && `Scheduled for ${scheduleAt ? new Date(scheduleAt).toLocaleString("en-IN") : "—"}.`}
                {sendMode === "recurring" && `Recurring ${recurringFreq} at ${recurringTime}.`}
                {counts.invalid > 0 && ` · ${counts.invalid} invalid skipped.`}
                {counts.duplicate > 0 && ` · ${counts.duplicate} duplicate skipped.`}
                {counts.optOut > 0 && ` · ${counts.optOut} opt-out skipped.`}
              </div>
            </>
          ) : (
            <>
              <div className="text-sm font-semibold text-amber-700 dark:text-amber-400">Resolve before sending</div>
              <ul className="mt-1 space-y-0.5">
                {warnings.map((w, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <span className="w-1 h-1 rounded-full bg-amber-500 shrink-0" /> {w}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </Card>
  );
}

// ----------------- Live WhatsApp preview -----------------

function PhonePreview(props: {
  message: string;
  rawMessage: string;
  recipientName: string;
  attachment: Attachment | null;
  previewDark: boolean;
  setPreviewDark: (b: boolean) => void;
}) {
  const { message, rawMessage, recipientName, attachment, previewDark, setPreviewDark } = props;
  const now = new Date();
  const timeStr = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });

  return (
    <div>
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold">Live preview</div>
            <div className="text-[10px] text-muted-foreground truncate">As {recipientName}</div>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-7 text-xs shrink-0"
          onClick={() => setPreviewDark(!previewDark)}
        >
          {previewDark ? <><Moon className="w-3.5 h-3.5 mr-1" /> Dark</> : <><Sun className="w-3.5 h-3.5 mr-1" /> Light</>}
        </Button>
      </div>

      {/* Phone frame */}
      <div className="relative mx-auto w-[320px]">
        <div className="rounded-[2.4rem] bg-zinc-950 border-[3px] border-zinc-800 p-1.5 shadow-2xl shadow-black/40">
          <div className="relative rounded-[2rem] overflow-hidden h-[600px] flex flex-col">
            {/* Status bar + chat header */}
            <div className={cn("relative shrink-0", previewDark ? "bg-[#1f2c33]" : "bg-[#008069]")}>
              <div className="flex items-center justify-between h-7 px-5 text-[11px] font-medium text-white relative">
                <span className="tabular-nums">9:41</span>
                <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-20 h-3.5 bg-black rounded-full" />
                <div className="flex items-center gap-1">
                  <SignalHigh className="w-3 h-3" />
                  <Wifi className="w-3 h-3" />
                  <BatteryFull className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-center gap-2 px-2.5 pb-2 text-white">
                <ChevronLeft className="w-5 h-5 shrink-0 opacity-90" />
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 grid place-items-center text-xs font-bold shrink-0">
                  {initials(recipientName)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{recipientName}</div>
                  <div className="text-[10px] text-white/70">online</div>
                </div>
                {/* Theme toggle on the phone */}
                <button
                  type="button"
                  onClick={() => setPreviewDark(!previewDark)}
                  className="w-7 h-7 grid place-items-center rounded-full hover:bg-white/10 transition-colors"
                  aria-label="Toggle preview theme"
                >
                  {previewDark ? <Sun className="w-4 h-4 opacity-90" /> : <Moon className="w-4 h-4 opacity-90" />}
                </button>
                <Video className="w-4 h-4 opacity-80 shrink-0" />
                <Phone className="w-4 h-4 opacity-80 shrink-0" />
                <MoreVertical className="w-4 h-4 opacity-80 shrink-0" />
              </div>
            </div>

            {/* Chat area */}
            <div
              className={cn(
                "flex-1 overflow-y-auto scroll-thin px-3 py-3 space-y-2",
                previewDark ? "bg-[#0b141a]" : "bg-[#efeae2]",
              )}
              style={{
                backgroundImage: previewDark
                  ? "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.015) 0, transparent 50%), radial-gradient(circle at 80% 70%, rgba(255,255,255,0.015) 0, transparent 50%)"
                  : "radial-gradient(circle at 20% 20%, rgba(0,0,0,0.015) 0, transparent 50%), radial-gradient(circle at 80% 70%, rgba(0,0,0,0.015) 0, transparent 50%)",
              }}
            >
              {/* Encryption notice */}
              <div className="flex justify-center mb-1">
                <span
                  className={cn(
                    "text-[9px] px-2 py-0.5 rounded-md text-center max-w-[230px] leading-tight",
                    previewDark ? "bg-[#1f2c33] text-white/60" : "bg-white/90 text-zinc-500 shadow-sm",
                  )}
                >
                  🔒 Messages are end-to-end encrypted. No one outside this chat can read them.
                </span>
              </div>
              {/* Date chip */}
              <div className="flex justify-center mb-1">
                <span
                  className={cn(
                    "text-[10px] px-2 py-0.5 rounded-md font-medium",
                    previewDark ? "bg-[#1f2c33] text-white/70" : "bg-white/90 text-zinc-500 shadow-sm",
                  )}
                >
                  Today
                </span>
              </div>

              {/* Outbound message */}
              {rawMessage.trim() || attachment ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="flex justify-end"
                >
                  <div className="relative max-w-[260px]">
                    {/* Bubble tail */}
                    <div className="absolute top-0 -right-2 w-3 h-3 bg-emerald-500 rotate-45 rounded-[2px]" />
                    <div className="relative bg-emerald-500 text-white rounded-2xl rounded-tr-sm px-2.5 py-1.5 shadow-md">
                      {attachment && (
                        <div className="mb-1 -mx-1 -mt-0.5">
                          <AttachmentRender type={attachment.type} name={attachment.name} />
                        </div>
                      )}
                      {message && (
                        <div className="text-[13px] whitespace-pre-wrap leading-[1.45] break-words">
                          {renderWhatsAppText(message)}
                        </div>
                      )}
                      <div className="flex items-center justify-end gap-1 mt-0.5 -mb-0.5">
                        <span className="text-[10px] text-white/80">{timeStr}</span>
                        <CheckCheck className="w-3.5 h-3.5 text-teal-50" />
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <div className="flex justify-center">
                  <span
                    className={cn(
                      "text-[11px] px-3 py-1.5 rounded-lg text-center max-w-[240px]",
                      previewDark ? "bg-[#1f2c33] text-white/50" : "bg-white/90 text-zinc-500 shadow-sm",
                    )}
                  >
                    Start typing to see your message preview…
                  </span>
                </div>
              )}
            </div>

            {/* Input bar (decorative) */}
            <div
              className={cn(
                "flex items-center gap-2 px-2.5 py-2 border-t shrink-0",
                previewDark ? "bg-[#1f2c33] border-black/20" : "bg-[#f0f0f0] border-black/10",
              )}
            >
              <div
                className={cn(
                  "flex-1 h-7 rounded-full px-3 flex items-center text-[11px]",
                  previewDark ? "bg-[#2a3942] text-white/40" : "bg-white text-zinc-400",
                )}
              >
                Type a message
              </div>
              <div className="w-7 h-7 rounded-full bg-emerald-500 grid place-items-center shrink-0">
                <Mic className="w-3.5 h-3.5 text-white" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 text-center text-[11px] text-muted-foreground px-4">
        Preview interpolates <code className="font-mono px-1 rounded bg-muted">{`{{variables}}`}</code> from your first valid recipient.
      </div>
    </div>
  );
}

// ----------------- Attachment render (in preview bubble) -----------------

function AttachmentRender({ type, name }: { type: AttachmentType; name: string }) {
  if (type === "image") {
    return (
      <div className="w-[230px] rounded-lg overflow-hidden">
        <div className="aspect-video bg-gradient-to-br from-emerald-400 via-teal-500 to-emerald-600 grid place-items-center relative">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.25),transparent_50%)]" />
          <div className="relative text-center text-white">
            <div className="text-lg font-bold tracking-tight">DIWALI25</div>
            <div className="text-[10px] opacity-90">25% OFF · Limited time</div>
          </div>
        </div>
        <div className="bg-black/15 px-2 py-1 text-[10px] truncate">{name}</div>
      </div>
    );
  }
  if (type === "video") {
    return (
      <div className="w-[230px] rounded-lg overflow-hidden">
        <div className="aspect-video bg-gradient-to-br from-zinc-700 to-zinc-900 grid place-items-center relative">
          <div className="w-10 h-10 rounded-full bg-white/90 grid place-items-center">
            <div className="w-0 h-0 border-l-[10px] border-l-zinc-900 border-y-[7px] border-y-transparent ml-1" />
          </div>
          <div className="absolute bottom-1.5 left-2 text-[10px] text-white/80 bg-black/40 px-1.5 py-0.5 rounded">0:32</div>
        </div>
        <div className="bg-black/15 px-2 py-1 text-[10px] truncate">{name}</div>
      </div>
    );
  }
  if (type === "document") {
    return (
      <div className="w-[230px] rounded-lg bg-white/15 p-2 flex items-center gap-2">
        <div className="w-9 h-10 rounded bg-rose-500 grid place-items-center shrink-0">
          <FileText className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[12px] font-medium truncate">{name}</div>
          <div className="text-[10px] text-white/70">2.4 MB · PDF</div>
        </div>
      </div>
    );
  }
  // audio
  return (
    <div className="w-[230px] rounded-lg bg-white/15 p-2 flex items-center gap-2">
      <div className="w-8 h-8 rounded-full bg-white/90 grid place-items-center shrink-0">
        <div className="w-0 h-0 border-l-[8px] border-l-zinc-900 border-y-[5px] border-y-transparent ml-0.5" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-[2px] h-6">
          {Array.from({ length: 28 }).map((_, i) => (
            <div
              key={i}
              className="flex-1 bg-white/70 rounded-full"
              style={{ height: `${20 + Math.abs(Math.sin(i * 1.3)) * 70}%` }}
            />
          ))}
        </div>
        <div className="flex justify-between text-[9px] text-white/70 mt-0.5">
          <span>0:08</span>
          <span>0:24</span>
        </div>
      </div>
    </div>
  );
}
