"use client";

import * as React from "react";
import {
  Users, UserPlus, Upload, Download, Search, Tag, MoreHorizontal, Trash2,
  Mail, Ban, CheckCircle2, AlertCircle, X, Plus, MessageSquare,
  Building2, Phone, Filter, Sparkles, FileText, ClipboardPaste, Inbox,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter,
} from "@/components/ui/sheet";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
  DialogFooter, DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useApp } from "@/lib/store";
import { toast } from "sonner";
import type { Contact } from "@/lib/types";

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

function normalizePhone(p: string): string {
  const trimmed = (p || "").trim();
  if (!trimmed) return "";
  let out = trimmed.replace(/[\s\-()]/g, "");
  if (!out.startsWith("+") && !out.startsWith("00")) out = "+" + out;
  return out;
}

function isValidPhone(p: string): boolean {
  const cleaned = (p || "").replace(/[\s\-()]/g, "");
  if (!cleaned) return false;
  if (!/^\+?\d+$/.test(cleaned)) return false;
  return cleaned.replace(/\D/g, "").length >= 7 && cleaned.replace(/\D/g, "").length <= 15;
}

function phoneKey(p: string): string {
  return normalizePhone(p).replace(/\D/g, "");
}

function toCSV(rows: Contact[]): string {
  const headers = ["Name", "Phone", "Email", "Company", "Tags", "Notes", "OptOut", "Messages", "AssignedAgent"];
  const esc = (v: unknown) => {
    const s = String(v ?? "");
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  };
  const lines = [headers.join(",")];
  for (const r of rows) {
    lines.push([
      r.name, r.phone, r.email ?? "", r.company ?? "",
      (r.tags ?? []).join("|"), r.notes ?? "",
      r.optOut ? "yes" : "no", String(r.totalMessages ?? 0), r.assignedAgent ?? "",
    ].map(esc).join(","));
  }
  return lines.join("\n");
}

function downloadCSV(filename: string, csv: string) {
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

type RowStatus = "valid" | "invalid" | "duplicate" | "optout";

interface ParsedRow {
  id: string;
  name: string;
  phone: string;
  email: string;
  company: string;
  normalized: string;
  status: RowStatus;
}

function parsePasteNumbers(raw: string, existing: Contact[]): ParsedRow[] {
  const tokens = raw.split(/[\s,;\n]+/).map((t) => t.trim()).filter(Boolean);
  const seen = new Set<string>();
  const existingOptout = new Set(existing.filter((c) => c.optOut).map((c) => phoneKey(c.phone)));
  return tokens.map((token, idx) => {
    const normalized = normalizePhone(token);
    const key = phoneKey(token);
    let status: RowStatus = "valid";
    if (!isValidPhone(token)) status = "invalid";
    else if (existingOptout.has(key)) status = "optout";
    else if (seen.has(key)) status = "duplicate";
    if (status === "valid") seen.add(key);
    return {
      id: `r${idx}-${key}`,
      name: "",
      phone: token,
      email: "",
      company: "",
      normalized,
      status,
    };
  });
}

function parseCSV(raw: string, existing: Contact[]): ParsedRow[] {
  const lines = raw.split(/\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return [];
  let startIdx = 0;
  const firstCols = lines[0].split(",").map((c) => c.trim().toLowerCase());
  if (firstCols.some((c) => ["name", "phone", "email", "company"].includes(c))) {
    startIdx = 1;
  }
  const seen = new Set<string>();
  const existingOptout = new Set(existing.filter((c) => c.optOut).map((c) => phoneKey(c.phone)));
  const rows: ParsedRow[] = [];
  for (let i = startIdx; i < lines.length; i++) {
    const cols = lines[i].split(",").map((c) => c.trim());
    const name = cols[0] || "";
    const phone = cols[1] || "";
    const email = cols[2] || "";
    const company = cols[3] || "";
    const key = phoneKey(phone);
    let status: RowStatus = "valid";
    if (!isValidPhone(phone)) status = "invalid";
    else if (existingOptout.has(key)) status = "optout";
    else if (seen.has(key)) status = "duplicate";
    if (status === "valid") seen.add(key);
    rows.push({
      id: `r${i}-${key}`,
      name, phone, email, company,
      normalized: normalizePhone(phone),
      status,
    });
  }
  return rows;
}

const STATUS_META: Record<RowStatus, { label: string; className: string }> = {
  valid:     { label: "Valid",     className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20" },
  invalid:   { label: "Invalid",   className: "bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-rose-500/20" },
  duplicate: { label: "Duplicate", className: "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20" },
  optout:    { label: "Opted-out", className: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-300 ring-zinc-500/20" },
};

/* ============================================================ *
 * Sub-components
 * ============================================================ */

function StatCard({
  icon: Icon, label, value, accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string; value: number; accent: "emerald" | "teal" | "rose" | "amber";
}) {
  const accents: Record<string, { bg: string; text: string; ring: string }> = {
    emerald: { bg: "bg-emerald-500/10", text: "text-emerald-500", ring: "ring-emerald-500/20" },
    teal:    { bg: "bg-teal-500/10",    text: "text-teal-500",    ring: "ring-teal-500/20" },
    rose:    { bg: "bg-rose-500/10",    text: "text-rose-500",    ring: "ring-rose-500/20" },
    amber:   { bg: "bg-amber-500/10",   text: "text-amber-500",   ring: "ring-amber-500/20" },
  };
  const a = accents[accent];
  return (
    <Card className="p-4 sm:p-5 relative overflow-hidden hover:shadow-md transition-shadow group">
      <div className={cn("absolute -top-8 -right-8 w-24 h-24 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity", a.bg)} />
      <div className="flex items-center gap-3 relative">
        <div className={cn("w-9 h-9 rounded-lg grid place-items-center ring-1 shrink-0", a.bg, a.text, a.ring)}>
          <Icon className="w-[18px] h-[18px]" />
        </div>
        <div className="min-w-0">
          <div className="text-2xl font-semibold tracking-tight tabular-nums leading-none">{value}</div>
          <div className="text-xs text-muted-foreground mt-1.5 truncate">{label}</div>
        </div>
      </div>
    </Card>
  );
}

function ContactsSkeleton() {
  return (
    <Card className="p-0 overflow-hidden">
      <div className="p-0">
        <div className="max-h-[60vh] overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {Array.from({ length: 8 }).map((_, i) => (
                  <TableHead key={i}><Skeleton className="h-4 w-full" /></TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 8 }).map((_, i) => (
                <TableRow key={i} className="hover:bg-transparent">
                  <TableCell className="pl-4"><Skeleton className="w-4 h-4 rounded" /></TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Skeleton className="w-9 h-9 rounded-full" />
                      <div className="space-y-1.5">
                        <Skeleton className="h-3 w-32" />
                        <Skeleton className="h-3 w-40" />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell><Skeleton className="h-3 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-3 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-3 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-3 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-3 w-8 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-3 w-16" /></TableCell>
                  <TableCell />
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </Card>
  );
}

function EmptyState({
  hasQuery, onAdd, onImport,
}: { hasQuery: boolean; onAdd: () => void; onImport: () => void }) {
  return (
    <Card className="p-10 sm:p-16 text-center">
      <div className="mx-auto w-14 h-14 rounded-2xl grid place-items-center bg-primary/10 text-primary ring-1 ring-primary/20 mb-4">
        <Users className="w-7 h-7" />
      </div>
      <h3 className="text-lg font-semibold">{hasQuery ? "No matches found" : "No contacts yet"}</h3>
      <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
        {hasQuery
          ? "Try a different search term or clear filters to see all your contacts."
          : "Import or add your first contact to start building your CRM."}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2 mt-5">
        <Button variant="outline" size="sm" onClick={onImport}>
          <Upload className="w-4 h-4 mr-1.5" /> Import
        </Button>
        <Button size="sm" onClick={onAdd}>
          <UserPlus className="w-4 h-4 mr-1.5" /> Add contact
        </Button>
      </div>
    </Card>
  );
}

function BulkTagDialog({ onAdd }: { onAdd: (tag: string) => void }) {
  const [open, setOpen] = React.useState(false);
  const [tag, setTag] = React.useState("");
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setTag(""); }}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Tag className="w-4 h-4 mr-1.5" /> Add tag
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add tag to selected</DialogTitle>
          <DialogDescription>Enter a tag to apply to every selected contact.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2 py-1">
          <Label htmlFor="bulk-tag">Tag name</Label>
          <Input
            id="bulk-tag"
            placeholder="e.g. vip, customer, lead"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && tag.trim()) { onAdd(tag.trim()); setOpen(false); setTag(""); } }}
            autoFocus
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            disabled={!tag.trim()}
            onClick={() => { onAdd(tag.trim()); setOpen(false); setTag(""); }}
          >
            Apply tag
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ----------- Import Dialog ----------- */

function ImportDialog({
  open, onOpenChange, onDone, existing,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onDone: () => void;
  existing: Contact[];
}) {
  const [tab, setTab] = React.useState<"paste" | "csv">("paste");
  const [raw, setRaw] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const rows = React.useMemo<ParsedRow[]>(() => {
    if (!raw.trim()) return [];
    return tab === "paste" ? parsePasteNumbers(raw, existing) : parseCSV(raw, existing);
  }, [raw, tab, existing]);

  const counts = React.useMemo(() => {
    const c = { valid: 0, invalid: 0, duplicate: 0, optout: 0 };
    for (const r of rows) c[r.status]++;
    return c;
  }, [rows]);

  function reset() {
    setRaw("");
    setTab("paste");
    setSubmitting(false);
  }

  async function handleImport() {
    const validRows = rows.filter((r) => r.status === "valid");
    if (validRows.length === 0) {
      toast.error("No valid contacts to import");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        contacts: validRows.map((r) => ({
          name: r.name || r.normalized,
          phone: r.normalized,
          email: r.email || undefined,
          company: r.company || undefined,
        })),
      };
      const res = await fetch("/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      toast.success(`Imported ${data.created ?? validRows.length} contact${(data.created ?? validRows.length) === 1 ? "" : "s"}`);
      reset();
      onDone();
    } catch {
      toast.error("Import failed");
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) reset(); }}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="w-4 h-4 text-primary" /> Import contacts
          </DialogTitle>
          <DialogDescription>
            Paste phone numbers or CSV rows. We'll validate and deduplicate before adding them to your CRM.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(v) => { setTab(v as "paste" | "csv"); setRaw(""); }}>
          <TabsList>
            <TabsTrigger value="paste" className="gap-1.5">
              <ClipboardPaste className="w-3.5 h-3.5" /> Paste numbers
            </TabsTrigger>
            <TabsTrigger value="csv" className="gap-1.5">
              <FileText className="w-3.5 h-3.5" /> CSV
            </TabsTrigger>
          </TabsList>

          <TabsContent value="paste" className="space-y-2">
            <Label htmlFor="paste-area">Phone numbers</Label>
            <Textarea
              id="paste-area"
              placeholder={"e.g.\n+1 555 010 1234, +44 7700 900123\n+91 98765 43210"}
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              rows={5}
              className="font-mono text-xs"
            />
            <p className="text-xs text-muted-foreground">Separate numbers with commas, spaces, or new lines.</p>
          </TabsContent>

          <TabsContent value="csv" className="space-y-2">
            <Label htmlFor="csv-area">CSV content</Label>
            <Textarea
              id="csv-area"
              placeholder={"Name,Phone,Email,Company\nJane Doe,+15550101234,jane@acme.com,Acme\nJohn,+447700900123,,Globex"}
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              rows={6}
              className="font-mono text-xs"
            />
            <p className="text-xs text-muted-foreground">
              Header row is auto-detected. Columns: Name, Phone, Email, Company.
            </p>
          </TabsContent>
        </Tabs>

        {/* Preview */}
        {rows.length > 0 && (
          <div className="rounded-xl border border-border overflow-hidden">
            <div className="flex items-center justify-between px-3 py-2 bg-muted/40 border-b border-border">
              <div className="text-xs font-medium">Preview · {rows.length} row{rows.length === 1 ? "" : "s"}</div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(["valid", "duplicate", "invalid", "optout"] as RowStatus[]).map((s) =>
                  counts[s] > 0 ? (
                    <Badge key={s} variant="outline" className={cn("text-[10px] gap-1 font-normal capitalize", STATUS_META[s].className)}>
                      {counts[s]} {STATUS_META[s].label.toLowerCase()}
                    </Badge>
                  ) : null
                )}
              </div>
            </div>
            <div className="max-h-56 overflow-y-auto scroll-thin">
              <Table>
                <TableHeader className="sticky top-0 bg-card z-10">
                  <TableRow className="hover:bg-transparent">
                    {tab === "csv" && <TableHead className="pl-3 text-xs">Name</TableHead>}
                    <TableHead className={cn("text-xs", tab === "paste" && "pl-3")}>Phone</TableHead>
                    {tab === "csv" && <TableHead className="text-xs">Email</TableHead>}
                    {tab === "csv" && <TableHead className="text-xs">Company</TableHead>}
                    <TableHead className="text-xs text-right pr-3">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.id} className="hover:bg-transparent">
                      {tab === "csv" && <TableCell className="pl-3 text-xs">{r.name || "—"}</TableCell>}
                      <TableCell className={cn("text-xs font-mono", tab === "paste" && "pl-3")}>{r.normalized || r.phone}</TableCell>
                      {tab === "csv" && <TableCell className="text-xs text-muted-foreground">{r.email || "—"}</TableCell>}
                      {tab === "csv" && <TableCell className="text-xs text-muted-foreground">{r.company || "—"}</TableCell>}
                      <TableCell className="text-right pr-3">
                        <Badge variant="outline" className={cn("text-[10px] font-medium capitalize", STATUS_META[r.status].className)}>
                          {STATUS_META[r.status].label}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-2">
          <div className="text-xs text-muted-foreground mr-auto">
            {counts.valid > 0 ? (
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                {counts.valid} ready to import
              </span>
            ) : rows.length > 0 ? (
              <span className="flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
                Nothing to import
              </span>
            ) : null}
          </div>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            disabled={counts.valid === 0 || submitting}
            onClick={handleImport}
          >
            {submitting ? "Importing…" : `Import ${counts.valid || ""}`.trim()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ----------- Add Contact Dialog ----------- */

function AddContactDialog({
  open, onOpenChange, onCreated,
}: { open: boolean; onOpenChange: (o: boolean) => void; onCreated: () => void }) {
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [company, setCompany] = React.useState("");
  const [tags, setTags] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  function reset() {
    setName(""); setPhone(""); setEmail(""); setCompany(""); setTags(""); setNotes("");
    setSubmitting(false);
  }

  async function handleSubmit() {
    if (!name.trim() || !phone.trim()) {
      toast.error("Name and phone are required");
      return;
    }
    if (!isValidPhone(phone)) {
      toast.error("Phone number looks invalid");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: normalizePhone(phone),
          email: email.trim() || undefined,
          company: company.trim() || undefined,
          tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
          notes: notes.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error();
      toast.success("Contact created");
      reset();
      onCreated();
    } catch {
      toast.error("Failed to create contact");
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) reset(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-primary" /> Add contact
          </DialogTitle>
          <DialogDescription>Create a new contact record in your CRM.</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-1">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="add-name">Name <span className="text-rose-500">*</span></Label>
            <Input id="add-name" placeholder="Jane Doe" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="add-phone">Phone <span className="text-rose-500">*</span></Label>
            <Input id="add-phone" placeholder="+1 555 010 1234" value={phone} onChange={(e) => setPhone(e.target.value)} className="font-mono" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="add-email">Email</Label>
            <Input id="add-email" type="email" placeholder="jane@acme.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="add-company">Company</Label>
            <Input id="add-company" placeholder="Acme Inc." value={company} onChange={(e) => setCompany(e.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="add-tags">Tags</Label>
            <Input id="add-tags" placeholder="vip, customer, lead" value={tags} onChange={(e) => setTags(e.target.value)} />
            <p className="text-xs text-muted-foreground">Comma-separated list of tags.</p>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="add-notes">Notes</Label>
            <Textarea id="add-notes" placeholder="Internal notes about this contact…" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={submitting} onClick={handleSubmit}>
            {submitting ? "Saving…" : "Save contact"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ----------- Detail Sheet ----------- */

function ContactDetailSheet({
  contact, onClose, onUpdated, onOpenConversation,
}: {
  contact: Contact | null;
  onClose: () => void;
  onUpdated: (c: Contact) => void;
  onOpenConversation: () => void;
}) {
  const [notes, setNotes] = React.useState("");
  const [tagInput, setTagInput] = React.useState("");
  const [savingNotes, setSavingNotes] = React.useState(false);
  const [editField, setEditField] = React.useState<string | null>(null);
  const [fieldDraft, setFieldDraft] = React.useState("");

  React.useEffect(() => {
    setNotes(contact?.notes ?? "");
    setTagInput("");
    setEditField(null);
  }, [contact?.id]);

  if (!contact) return null;

  async function patch(body: Partial<Contact>) {
    if (!contact) return;
    try {
      const res = await fetch(`/api/contacts/${contact.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error();
      const updated = (await res.json()) as Contact;
      onUpdated(updated);
      return updated;
    } catch {
      toast.error("Failed to update contact");
    }
  }

  async function handleSaveNotes() {
    if (!contact) return;
    setSavingNotes(true);
    await patch({ notes });
    setSavingNotes(false);
    toast.success("Notes saved");
  }

  async function handleAddTag() {
    if (!contact) return;
    const t = tagInput.trim();
    if (!t) return;
    if ((contact.tags ?? []).includes(t)) {
      toast.message("Tag already exists");
      setTagInput("");
      return;
    }
    const tags = [...(contact.tags ?? []), t];
    await patch({ tags });
    setTagInput("");
    toast.success(`Added tag "${t}"`);
  }

  async function handleRemoveTag(t: string) {
    if (!contact) return;
    const tags = (contact.tags ?? []).filter((x) => x !== t);
    await patch({ tags });
    toast.success(`Removed tag "${t}"`);
  }

  async function handleToggleOptOut(value: boolean) {
    if (!contact) return;
    await patch({ optOut: value });
    toast.success(value ? "Marked as opted-out" : "Re-subscribed");
  }

  async function commitField(field: "phone" | "email" | "company" | "name") {
    if (!contact) return;
    const value = fieldDraft.trim();
    await patch({ [field]: value || undefined });
    setEditField(null);
    toast.success("Updated");
  }

  function startEdit(field: string, current: string) {
    setEditField(field);
    setFieldDraft(current ?? "");
  }

  const fields: { key: "name" | "phone" | "email" | "company"; label: string; icon: React.ComponentType<{ className?: string }>; value?: string; mono?: boolean }[] = [
    { key: "name", label: "Name", icon: Users, value: contact.name },
    { key: "phone", label: "Phone", icon: Phone, value: contact.phone, mono: true },
    { key: "email", label: "Email", icon: Mail, value: contact.email },
    { key: "company", label: "Company", icon: Building2, value: contact.company },
  ];

  return (
    <Sheet open={!!contact} onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent side="right" className="w-full sm:max-w-md p-0 flex flex-col">
        {/* Header */}
        <SheetHeader className="p-5 pb-4 border-b border-border">
          <div className="flex items-start gap-3">
            <div className="relative shrink-0">
              <div
                className="w-12 h-12 rounded-full grid place-items-center text-white text-sm font-semibold shadow-sm"
                style={{ background: avatarGradient(contact.name) }}
              >
                {initials(contact.name)}
              </div>
              {contact.optOut && (
                <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-rose-500 ring-2 ring-background grid place-items-center">
                  <Ban className="w-2.5 h-2.5 text-white" />
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <SheetTitle className="truncate">{contact.name}</SheetTitle>
              <SheetDescription className="font-mono text-xs truncate">{contact.phone}</SheetDescription>
            </div>
          </div>
          <div className="flex items-center gap-2 mt-3">
            <Button size="sm" className="flex-1" onClick={onOpenConversation}>
              <MessageSquare className="w-4 h-4 mr-1.5" /> Open conversation
            </Button>
          </div>
        </SheetHeader>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto scroll-thin p-5 space-y-6">
          {/* Stat strip */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg bg-muted/40 p-3 text-center">
              <div className="text-lg font-semibold tabular-nums">{contact.totalMessages ?? 0}</div>
              <div className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-wide">Messages</div>
            </div>
            <div className="rounded-lg bg-muted/40 p-3 text-center">
              <div className="text-xs font-medium truncate">{timeAgo(contact.lastMessageAt)}</div>
              <div className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-wide">Last active</div>
            </div>
            <div className="rounded-lg bg-muted/40 p-3 text-center">
              <div className="text-xs font-medium truncate">
                {new Date(contact.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
              </div>
              <div className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-wide">Added</div>
            </div>
          </div>

          {/* Custom / profile fields */}
          <section>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Profile</h4>
            <div className="rounded-xl border border-border divide-y divide-border">
              {fields.map((f) => (
                <div key={f.key} className="flex items-center gap-3 px-3 py-2.5">
                  <div className="w-7 h-7 rounded-md grid place-items-center bg-muted text-muted-foreground shrink-0">
                    <f.icon className="w-3.5 h-3.5" />
                  </div>
                  {editField === f.key ? (
                    <Input
                      autoFocus
                      value={fieldDraft}
                      onChange={(e) => setFieldDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") commitField(f.key);
                        if (e.key === "Escape") setEditField(null);
                      }}
                      className={cn("h-8 text-sm", f.mono && "font-mono")}
                    />
                  ) : (
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{f.label}</div>
                      <div className={cn("text-sm truncate", !f.value && "text-muted-foreground italic", f.mono && "font-mono")}>
                        {f.value || "—"}
                      </div>
                    </div>
                  )}
                  {editField === f.key ? (
                    <div className="flex items-center gap-1">
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => commitField(f.key)}>
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditField(null)}>
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      size="sm" variant="ghost" className="h-7 text-xs text-muted-foreground hover:text-foreground"
                      onClick={() => startEdit(f.key, f.value ?? "")}
                    >
                      Edit
                    </Button>
                  )}
                </div>
              ))}
              <div className="flex items-center gap-3 px-3 py-2.5">
                <div className="w-7 h-7 rounded-md grid place-items-center bg-muted text-muted-foreground shrink-0">
                  <Users className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Assigned agent</div>
                  <div className={cn("text-sm truncate", !contact.assignedAgent && "text-muted-foreground italic")}>
                    {contact.assignedAgent || "Unassigned"}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Tags */}
          <section>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Tags</h4>
            <div className="flex flex-wrap gap-1.5 items-center">
              {(contact.tags ?? []).map((t) => (
                <Badge key={t} variant="secondary" className="gap-1 font-normal pr-1.5">
                  {t}
                  <button
                    onClick={() => handleRemoveTag(t)}
                    className="ml-0.5 rounded-full hover:bg-foreground/10 p-0.5"
                    aria-label={`Remove ${t}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
              {(contact.tags ?? []).length === 0 && (
                <span className="text-xs text-muted-foreground italic">No tags yet</span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-2">
              <Input
                placeholder="Add a tag…"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleAddTag(); }}
                className="h-8 text-sm"
              />
              <Button size="sm" variant="outline" className="h-8" onClick={handleAddTag} disabled={!tagInput.trim()}>
                <Plus className="w-3.5 h-3.5" />
              </Button>
            </div>
          </section>

          {/* Opt-out */}
          <section className="flex items-center justify-between rounded-xl border border-border p-3">
            <div>
              <div className="text-sm font-medium flex items-center gap-1.5">
                <Ban className="w-3.5 h-3.5" /> Opted out
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                When on, this contact won't receive campaign messages.
              </div>
            </div>
            <Switch checked={contact.optOut} onCheckedChange={handleToggleOptOut} />
          </section>

          {/* Notes */}
          <section>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Notes</h4>
            <Textarea
              placeholder="Add private notes about this contact…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={5}
            />
            <div className="flex justify-end mt-2">
              <Button
                size="sm"
                onClick={handleSaveNotes}
                disabled={savingNotes || notes === (contact.notes ?? "")}
              >
                {savingNotes ? "Saving…" : "Save notes"}
              </Button>
            </div>
          </section>
        </div>

        <SheetFooter className="p-4 border-t border-border flex-row gap-2">
          <Button
            variant="destructive" size="sm" className="flex-1"
            onClick={async () => {
              if (!contact) return;
              if (!confirm("Delete this contact? This cannot be undone.")) return;
              try {
                await fetch(`/api/contacts/${contact.id}`, { method: "DELETE" });
                toast.success("Contact deleted");
                onClose();
                onUpdated({ ...contact, id: "__deleted__" } as Contact);
              } catch {
                toast.error("Delete failed");
              }
            }}
          >
            <Trash2 className="w-4 h-4 mr-1.5" /> Delete contact
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

/* ============================================================ *
 * Main view
 * ============================================================ */

export function ContactsView() {
  const { setView } = useApp();
  const [contacts, setContacts] = React.useState<Contact[] | null>(null);
  const [query, setQuery] = React.useState("");
  const [debouncedQuery, setDebouncedQuery] = React.useState("");
  const [tagFilter, setTagFilter] = React.useState<string | null>(null);
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [activeContact, setActiveContact] = React.useState<Contact | null>(null);
  const [importOpen, setImportOpen] = React.useState(false);
  const [addOpen, setAddOpen] = React.useState(false);

  // Debounce search
  React.useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(t);
  }, [query]);

  const load = React.useCallback(() => {
    setContacts(null);
    const params = new URLSearchParams();
    if (debouncedQuery) params.set("q", debouncedQuery);
    if (tagFilter) params.set("tag", tagFilter);
    fetch(`/api/contacts?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => setContacts(Array.isArray(data) ? data : []))
      .catch(() => {
        toast.error("Failed to load contacts");
        setContacts([]);
      });
  }, [debouncedQuery, tagFilter]);

  React.useEffect(() => { load(); }, [load]);

  // Tag counts from the currently-loaded list
  const tagCounts = React.useMemo(() => {
    const m = new Map<string, number>();
    (contacts ?? []).forEach((c) => (c.tags ?? []).forEach((t) => m.set(t, (m.get(t) ?? 0) + 1)));
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  }, [contacts]);

  const stats = React.useMemo(() => {
    const list = contacts ?? [];
    return {
      total: list.length,
      withEmail: list.filter((c) => !!c.email).length,
      optedOut: list.filter((c) => c.optOut).length,
      tagged: list.filter((c) => (c.tags ?? []).length > 0).length,
    };
  }, [contacts]);

  const allSelected = (contacts?.length ?? 0) > 0 && selectedIds.size === contacts!.length;
  const someSelected = selectedIds.size > 0;

  function toggleSelectAll() {
    if (!contacts) return;
    if (allSelected) setSelectedIds(new Set());
    else setSelectedIds(new Set(contacts.map((c) => c.id)));
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleBulkDelete() {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    if (!confirm(`Delete ${ids.length} contact${ids.length > 1 ? "s" : ""}? This cannot be undone.`)) return;
    try {
      await Promise.all(ids.map((id) => fetch(`/api/contacts/${id}`, { method: "DELETE" })));
      toast.success(`Deleted ${ids.length} contact${ids.length > 1 ? "s" : ""}`);
      setSelectedIds(new Set());
      load();
    } catch {
      toast.error("Bulk delete failed");
    }
  }

  async function handleBulkAddTag(tag: string) {
    const ids = Array.from(selectedIds);
    if (!tag || ids.length === 0) return;
    try {
      await Promise.all(ids.map(async (id) => {
        const c = (contacts ?? []).find((x) => x.id === id);
        if (!c) return;
        const tags = Array.from(new Set([...(c.tags ?? []), tag]));
        await fetch(`/api/contacts/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tags }),
        });
      }));
      toast.success(`Tagged ${ids.length} contact${ids.length > 1 ? "s" : ""} with "${tag}"`);
      load();
    } catch {
      toast.error("Bulk tag failed");
    }
  }

  function handleExportSelected() {
    const selected = (contacts ?? []).filter((c) => selectedIds.has(c.id));
    if (selected.length === 0) return;
    downloadCSV(`flowwa-contacts-${selected.length}.csv`, toCSV(selected));
    toast.success(`Exported ${selected.length} contacts`);
  }

  function handleExportAll() {
    if (!contacts || contacts.length === 0) {
      toast.error("No contacts to export");
      return;
    }
    downloadCSV(`flowwa-contacts.csv`, toCSV(contacts));
    toast.success(`Exported ${contacts.length} contacts`);
  }

  function handleRowUpdated(updated: Contact) {
    if (updated.id === "__deleted__") {
      setActiveContact(null);
      load();
      return;
    }
    setActiveContact(updated);
    setContacts((prev) =>
      prev ? prev.map((c) => (c.id === updated.id ? updated : c)) : prev
    );
  }

  return (
    <div className="h-full overflow-y-auto scroll-thin">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Contacts</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Your unified CRM — manage subscribers, leads, and customers in one place.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
              <Upload className="w-4 h-4 mr-1.5" /> Import
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportAll}>
              <Download className="w-4 h-4 mr-1.5" /> Export CSV
            </Button>
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <UserPlus className="w-4 h-4 mr-1.5" /> Add Contact
            </Button>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StatCard icon={Users} label="Total contacts" value={stats.total} accent="emerald" />
          <StatCard icon={Mail} label="With email" value={stats.withEmail} accent="teal" />
          <StatCard icon={Ban} label="Opted-out" value={stats.optedOut} accent="rose" />
          <StatCard icon={Tag} label="Tagged" value={stats.tagged} accent="amber" />
        </div>

        {/* Toolbar */}
        <Card className="p-3 sm:p-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search name, phone, email, company…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="md:w-52 justify-between shrink-0">
                  <span className="flex items-center gap-2 truncate">
                    <Filter className="w-4 h-4 shrink-0" />
                    <span className="truncate">{tagFilter ?? "All tags"}</span>
                  </span>
                  {tagFilter && (
                    <X
                      className="w-3.5 h-3.5 text-muted-foreground hover:text-foreground"
                      onClick={(e) => { e.stopPropagation(); setTagFilter(null); }}
                    />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 max-h-72 overflow-y-auto scroll-thin">
                <DropdownMenuLabel>Filter by tag</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setTagFilter(null)}>
                  <span className="flex-1">All tags</span>
                  {!tagFilter && <CheckCircle2 className="w-4 h-4 text-primary" />}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {tagCounts.length === 0 && (
                  <div className="px-2 py-3 text-xs text-muted-foreground text-center">No tags yet</div>
                )}
                {tagCounts.map(([tag, count]) => (
                  <DropdownMenuItem key={tag} onClick={() => setTagFilter(tag)}>
                    <span className="flex-1 truncate">{tag}</span>
                    <Badge variant="secondary" className="ml-2 tabular-nums font-normal">{count}</Badge>
                    {tagFilter === tag && <CheckCircle2 className="w-4 h-4 text-primary ml-1" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <div className="text-xs text-muted-foreground whitespace-nowrap md:ml-auto">
              {contacts === null ? "Loading…" : `${contacts.length} result${contacts.length === 1 ? "" : "s"}`}
            </div>
          </div>

          {/* Bulk actions bar */}
          <AnimatePresence initial={false}>
            {someSelected && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-3 pt-3 border-t border-border flex flex-wrap items-center gap-2">
                  <Badge variant="secondary" className="gap-1.5">
                    <CheckCircle2 className="w-3 h-3 text-primary" />
                    {selectedIds.size} selected
                  </Badge>
                  <Separator orientation="vertical" className="h-5 mx-1" />
                  <Button size="sm" variant="outline" onClick={handleExportSelected}>
                    <Download className="w-4 h-4 mr-1.5" /> Export selected
                  </Button>
                  <BulkTagDialog onAdd={handleBulkAddTag} />
                  <Button size="sm" variant="destructive" onClick={handleBulkDelete}>
                    <Trash2 className="w-4 h-4 mr-1.5" /> Delete {selectedIds.size}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setSelectedIds(new Set())}>
                    Clear
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>

        {/* Table / Loading / Empty */}
        {contacts === null ? (
          <ContactsSkeleton />
        ) : contacts.length === 0 ? (
          <EmptyState
            hasQuery={!!debouncedQuery || !!tagFilter}
            onAdd={() => setAddOpen(true)}
            onImport={() => setImportOpen(true)}
          />
        ) : (
          <Card className="p-0 overflow-hidden">
            <div className="max-h-[60vh] overflow-y-auto scroll-thin">
              <Table>
                <TableHeader className="sticky top-0 z-10 bg-card">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-10 pl-4">
                      <Checkbox
                        checked={allSelected}
                        onCheckedChange={toggleSelectAll}
                        aria-label="Select all"
                      />
                    </TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Tags</TableHead>
                    <TableHead>Last activity</TableHead>
                    <TableHead className="text-right">Messages</TableHead>
                    <TableHead>Agent</TableHead>
                    <TableHead className="w-10 pr-4" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {contacts.map((c, i) => {
                    const selected = selectedIds.has(c.id);
                    return (
                      <motion.tr
                        key={c.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: Math.min(i * 0.015, 0.2), duration: 0.25 }}
                        className={cn(
                          "border-b border-border transition-colors cursor-pointer group",
                          selected ? "bg-accent/40" : "hover:bg-accent/30"
                        )}
                        onClick={() => setActiveContact(c)}
                      >
                        <TableCell className="pl-4" onClick={(e) => e.stopPropagation()}>
                          <Checkbox
                            checked={selected}
                            onCheckedChange={() => toggleSelect(c.id)}
                            aria-label={`Select ${c.name}`}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="relative shrink-0">
                              <div
                                className="w-9 h-9 rounded-full grid place-items-center text-white text-xs font-semibold shadow-sm"
                                style={{ background: avatarGradient(c.name) }}
                              >
                                {initials(c.name)}
                              </div>
                              {c.optOut && (
                                <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-rose-500 ring-2 ring-card grid place-items-center">
                                  <Ban className="w-2 h-2 text-white" />
                                </span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="font-medium truncate max-w-[220px]">{c.name}</div>
                              {c.email && (
                                <div className="text-xs text-muted-foreground truncate max-w-[220px]">{c.email}</div>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground font-mono text-xs">{c.phone}</TableCell>
                        <TableCell className="text-muted-foreground text-sm">{c.company || "—"}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1 max-w-[200px]">
                            {(c.tags ?? []).slice(0, 2).map((t) => (
                              <Badge key={t} variant="secondary" className="font-normal text-[10px]">{t}</Badge>
                            ))}
                            {(c.tags ?? []).length > 2 && (
                              <Badge variant="outline" className="font-normal text-[10px]">
                                +{c.tags.length - 2}
                              </Badge>
                            )}
                            {(c.tags ?? []).length === 0 && (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {timeAgo(c.lastMessageAt)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          <span className={cn("font-medium", (c.totalMessages ?? 0) > 0 ? "text-foreground" : "text-muted-foreground")}>
                            {c.totalMessages ?? 0}
                          </span>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">{c.assignedAgent || "—"}</TableCell>
                        <TableCell className="pr-4" onClick={(e) => e.stopPropagation()}>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button size="icon" variant="ghost" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => setActiveContact(c)}>
                                <Sparkles className="w-4 h-4 mr-2" /> View details
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => setView("inbox")}>
                                <Inbox className="w-4 h-4 mr-2" /> Open conversation
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-rose-500 focus:text-rose-500"
                                onClick={async () => {
                                  try {
                                    await fetch(`/api/contacts/${c.id}`, { method: "DELETE" });
                                    toast.success("Contact deleted");
                                    load();
                                  } catch {
                                    toast.error("Delete failed");
                                  }
                                }}
                              >
                                <Trash2 className="w-4 h-4 mr-2" /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </motion.tr>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </Card>
        )}

        {/* Detail Sheet */}
        <ContactDetailSheet
          contact={activeContact}
          onClose={() => setActiveContact(null)}
          onUpdated={handleRowUpdated}
          onOpenConversation={() => {
            setActiveContact(null);
            setView("inbox");
          }}
        />

        {/* Import dialog */}
        <ImportDialog
          open={importOpen}
          onOpenChange={setImportOpen}
          onDone={load}
          existing={contacts ?? []}
        />

        {/* Add contact dialog */}
        <AddContactDialog
          open={addOpen}
          onOpenChange={setAddOpen}
          onCreated={load}
        />
      </div>
    </div>
  );
}
