"use client";

import * as React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Building2, User, Palette, Bell, Webhook, KeyRound, Database, Monitor, Shield,
  Plus, Trash2, Copy, Eye, EyeOff, Check, Upload, Download, Sun, Moon, Laptop,
  AlertTriangle, MoreVertical, Mail, Globe, Image as ImageIcon, Link2,
  ShieldCheck, LogOut, Smartphone, History,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const EASE = [0.22, 1, 0.36, 1] as const;

// ─────────────────────────────────────────────────────────────────────────────
// Static data
// ─────────────────────────────────────────────────────────────────────────────

const TABS = [
  { id: "workspace", label: "Workspace", icon: Building2 },
  { id: "profile", label: "Profile", icon: User },
  { id: "branding", label: "Branding", icon: Palette },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "webhooks", label: "Webhooks", icon: Webhook },
  { id: "api-keys", label: "API Keys", icon: KeyRound },
  { id: "data", label: "Data & Backup", icon: Database },
  { id: "appearance", label: "Appearance", icon: Monitor },
  { id: "security", label: "Security", icon: Shield },
] as const;

const ACCENT_OPTIONS = [
  { id: "emerald", color: "#10b981" },
  { id: "teal", color: "#14b8a6" },
  { id: "amber", color: "#f59e0b" },
  { id: "rose", color: "#fb7185" },
];

const TIMEZONES = [
  "Asia/Kolkata (IST)",
  "Asia/Dubai (GST)",
  "Europe/London (GMT)",
  "America/New_York (EST)",
  "America/Los_Angeles (PST)",
  "Asia/Singapore (SGT)",
];

const LANGUAGES = ["English", "Hindi", "Spanish", "Arabic", "Portuguese", "French"];

const WEBHOOK_EVENTS = [
  { id: "message.received", label: "Message received" },
  { id: "message.sent", label: "Message sent" },
  { id: "campaign.completed", label: "Campaign completed" },
  { id: "ticket.created", label: "Ticket created" },
  { id: "session.connected", label: "Session connected" },
  { id: "session.disconnected", label: "Session disconnected" },
  { id: "flow.published", label: "Flow published" },
];

type NotifKey =
  | "browser" | "desktop" | "email" | "digest"
  | "campaignCompletion" | "ticketAssigned" | "sessionDisconnect" | "flowError";

const NOTIF_ITEMS: { key: NotifKey; label: string; desc: string }[] = [
  { key: "browser", label: "Browser notifications", desc: "Get push notifications in your browser." },
  { key: "desktop", label: "Desktop notifications", desc: "Native desktop alerts via the FlowWA app." },
  { key: "email", label: "Email notifications", desc: "Receive important alerts via email." },
  { key: "digest", label: "Weekly digest", desc: "A summary of activity every Monday 9:00 AM." },
  { key: "campaignCompletion", label: "Campaign completion", desc: "When a bulk campaign finishes sending." },
  { key: "ticketAssigned", label: "Ticket assigned", desc: "When a ticket is assigned to you." },
  { key: "sessionDisconnect", label: "Session disconnect", desc: "When a WhatsApp session goes offline." },
  { key: "flowError", label: "Flow error", desc: "When an automation flow encounters an error." },
];

// ─────────────────────────────────────────────────────────────────────────────
// Main view
// ─────────────────────────────────────────────────────────────────────────────

export function SettingsView() {
  const [active, setActive] = React.useState<string>("workspace");

  return (
    <div className="h-full overflow-y-auto scroll-thin">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE }}
        >
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your workspace, profile, integrations and security.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-[230px_1fr] gap-6 items-start">
          {/* Vertical tab nav (horizontal scroll on mobile) */}
          <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible scroll-thin pb-1 lg:pb-0 lg:sticky lg:top-6">
            {TABS.map((t) => {
              const Icon = t.icon;
              const isActive = active === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActive(t.id)}
                  className={cn(
                    "group flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap lg:w-full",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Tab content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: EASE }}
              className="space-y-6 min-w-0"
            >
              {active === "workspace" && <WorkspaceTab />}
              {active === "profile" && <ProfileTab />}
              {active === "branding" && <BrandingTab />}
              {active === "notifications" && <NotificationsTab />}
              {active === "webhooks" && <WebhooksTab />}
              {active === "api-keys" && <ApiKeysTab />}
              {active === "data" && <DataTab />}
              {active === "appearance" && <AppearanceTab />}
              {active === "security" && <SecurityTab />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Workspace tab
// ─────────────────────────────────────────────────────────────────────────────

interface Member {
  id: string;
  name: string;
  email: string;
  role: "Owner" | "Admin" | "Agent";
  initials: string;
  color: string;
}

interface UsageData {
  plan: { id: string; label: string; price: string };
  usage: {
    messages: { used: number; limit: number; remaining: number; percentage: number; inbound: number; outbound: number; failed: number };
    sessions: { used: number; limit: number; remaining: number; percentage: number };
    seats: { used: number; limit: number; remaining: number; percentage: number };
    campaignsThisMonth: number;
    flowRuns: number;
    contacts: number;
    flows: number;
    tickets: number;
    chats: number;
  };
}

function WorkspaceTab() {
  const [name, setName] = React.useState("FlowWA HQ");
  const [slug, setSlug] = React.useState("flowwa-hq");
  const [members, setMembers] = React.useState<Member[]>([
    { id: "u1", name: "Aarav Sharma", email: "aarav@flowwa.io", role: "Owner", initials: "AS", color: "#10b981" },
    { id: "u2", name: "Priya Patel", email: "priya@flowwa.io", role: "Admin", initials: "PP", color: "#14b8a6" },
    { id: "u3", name: "Rohan Mehta", email: "rohan@flowwa.io", role: "Agent", initials: "RM", color: "#f59e0b" },
  ]);
  const [usage, setUsage] = React.useState<UsageData | null>(null);
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [inviteRole, setInviteRole] = React.useState("Agent");

  React.useEffect(() => {
    fetch("/api/usage")
      .then((r) => r.json())
      .then(setUsage)
      .catch(() => {});
  }, []);

  const removeMember = (id: string) => {
    setMembers((m) => m.filter((x) => x.id !== id));
    toast.success("Member removed");
  };

  const changeRole = (id: string, role: Member["role"]) => {
    setMembers((m) => m.map((x) => (x.id === id ? { ...x, role } : x)));
    toast.success(`Role updated to ${role}`);
  };

  const sendInvite = () => {
    if (!inviteEmail.includes("@")) {
      toast.error("Please enter a valid email");
      return;
    }
    toast.success(`Invitation sent to ${inviteEmail}`, { description: `Role: ${inviteRole}` });
    setInviteEmail("");
    setInviteRole("Agent");
    setInviteOpen(false);
  };

  return (
    <>
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="font-semibold">Workspace details</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Update your workspace identity.</p>
          </div>
          <Badge variant="secondary" className="bg-primary/10 text-primary gap-1.5 w-fit">
            <ShieldCheck className="w-3 h-3" /> {usage ? usage.plan.label : "Pro"} plan
          </Badge>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="ws-name">Workspace name</Label>
            <Input id="ws-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ws-slug">Workspace slug</Label>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground whitespace-nowrap">flowwa.app/</span>
              <Input id="ws-slug" value={slug} onChange={(e) => setSlug(e.target.value)} className="flex-1" />
            </div>
          </div>
        </div>
        <div className="flex justify-end mt-5">
          <Button onClick={() => toast.success("Workspace saved")}>
            <Check className="w-4 h-4 mr-1.5" /> Save changes
          </Button>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-semibold">Members</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {members.length} member{members.length !== 1 ? "s" : ""} in this workspace
            </p>
          </div>
          <Button size="sm" onClick={() => setInviteOpen(true)}>
            <Plus className="w-4 h-4 mr-1.5" /> Invite member
          </Button>
        </div>
        <div className="space-y-1 max-h-80 overflow-y-auto scroll-thin">
          {members.map((m) => (
            <div
              key={m.id}
              className="flex items-center gap-3 py-2.5 px-2 rounded-lg hover:bg-accent/50 transition-colors"
            >
              <div
                className="w-9 h-9 rounded-full grid place-items-center text-xs font-semibold text-white shrink-0"
                style={{ background: `linear-gradient(135deg, ${m.color}, ${m.color}aa)` }}
              >
                {m.initials}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{m.name}</div>
                <div className="text-xs text-muted-foreground truncate">{m.email}</div>
              </div>
              <Badge
                variant="secondary"
                className={cn(
                  "text-[10px] font-semibold",
                  m.role === "Owner" && "bg-primary/10 text-primary",
                  m.role === "Admin" && "bg-teal-500/10 text-teal-600 dark:text-teal-400",
                  m.role === "Agent" && "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                )}
              >
                {m.role}
              </Badge>
              {m.role !== "Owner" && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="w-7 h-7">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Change role</DropdownMenuLabel>
                    <DropdownMenuItem onClick={() => changeRole(m.id, "Admin")}>Admin</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => changeRole(m.id, "Agent")}>Agent</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-rose-600 dark:text-rose-400"
                      onClick={() => removeMember(m.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-2" /> Remove
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold">Plan & billing</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              You're on the {usage ? usage.plan.label : "Pro"} plan · {usage ? usage.plan.price : "₹2,499/mo"}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => toast.info("Opening billing portal…")}>
            Manage plan
          </Button>
        </div>
        <div className="grid grid-cols-3 gap-3 mt-4">
          <div className="rounded-lg border border-border p-3">
            <div className="text-xs text-muted-foreground">Sessions</div>
            <div className="text-sm font-semibold mt-1">{usage ? `${usage.usage.sessions.used} / ${usage.usage.sessions.limit}` : "…"}</div>
          </div>
          <div className="rounded-lg border border-border p-3">
            <div className="text-xs text-muted-foreground">Messages / mo</div>
            <div className="text-sm font-semibold mt-1">{usage ? `${usage.usage.messages.used.toLocaleString()} / ${usage.usage.messages.limit.toLocaleString()}` : "…"}</div>
          </div>
          <div className="rounded-lg border border-border p-3">
            <div className="text-xs text-muted-foreground">Seats</div>
            <div className="text-sm font-semibold mt-1">{usage ? `${usage.usage.seats.used} / ${usage.usage.seats.limit}` : `${members.length} / 10`}</div>
          </div>
        </div>
      </Card>

      {/* Invite dialog */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite team member</DialogTitle>
            <DialogDescription>
              Send an invitation to join your FlowWA workspace.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="invite-email">Email address</Label>
              <Input
                id="invite-email"
                type="email"
                placeholder="teammate@company.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="invite-role">Role</Label>
              <Select value={inviteRole} onValueChange={setInviteRole}>
                <SelectTrigger id="invite-role" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Admin">Admin</SelectItem>
                  <SelectItem value="Agent">Agent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInviteOpen(false)}>
              Cancel
            </Button>
            <Button onClick={sendInvite}>
              <Mail className="w-4 h-4 mr-1.5" /> Send invite
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Profile tab
// ─────────────────────────────────────────────────────────────────────────────

function ProfileTab() {
  const [name, setName] = React.useState("Aarav Sharma");
  const [email, setEmail] = React.useState("aarav@flowwa.io");
  const [phone, setPhone] = React.useState("+91 98765 43210");
  const [bio, setBio] = React.useState("Building WhatsApp automation for modern teams. Coffee → Code → Ship.");
  const [tz, setTz] = React.useState("Asia/Kolkata (IST)");
  const [lang, setLang] = React.useState("English");
  const fileRef = React.useRef<HTMLInputElement>(null);

  return (
    <Card className="p-6">
      <div className="mb-5">
        <h2 className="font-semibold">Your profile</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          This is how others will see you on the platform.
        </p>
      </div>

      {/* Avatar */}
      <div className="flex items-center gap-4 mb-6">
        <div
          className="w-16 h-16 rounded-full grid place-items-center text-lg font-semibold text-white shrink-0"
          style={{ background: "linear-gradient(135deg, #10b981, #14b8a6)" }}
        >
          AS
        </div>
        <div>
          <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
            <Upload className="w-4 h-4 mr-1.5" /> Change avatar
          </Button>
          <p className="text-xs text-muted-foreground mt-1.5">JPG, PNG or GIF · max 2MB</p>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={() => toast.success("Avatar updated")}
        />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="p-name">Full name</Label>
          <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="p-email">Email</Label>
          <Input id="p-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="p-phone">Phone</Label>
          <Input id="p-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="p-tz">Timezone</Label>
          <Select value={tz} onValueChange={setTz}>
            <SelectTrigger id="p-tz" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TIMEZONES.map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="p-bio">Bio</Label>
          <Textarea
            id="p-bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={3}
            maxLength={240}
          />
          <div className="text-xs text-muted-foreground text-right">{bio.length}/240</div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="p-lang">Language</Label>
          <Select value={lang} onValueChange={setLang}>
            <SelectTrigger id="p-lang" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map((l) => (
                <SelectItem key={l} value={l}>{l}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex justify-end mt-6">
        <Button onClick={() => toast.success("Profile saved")}>
          <Check className="w-4 h-4 mr-1.5" /> Save profile
        </Button>
      </div>
    </Card>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Branding tab
// ─────────────────────────────────────────────────────────────────────────────

function BrandingTab() {
  const [accent, setAccent] = React.useState("emerald");
  const [domain, setDomain] = React.useState("wa.flowwa.io");
  const [removeBranding, setRemoveBranding] = React.useState(false);
  const logoRef = React.useRef<HTMLInputElement>(null);

  return (
    <Card className="p-6">
      <div className="mb-5">
        <h2 className="font-semibold">Brand identity</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Customize how FlowWA looks for your team and customers.
        </p>
      </div>

      {/* Primary color */}
      <div className="space-y-3 mb-6">
        <Label>Primary color</Label>
        <div className="flex gap-3">
          {ACCENT_OPTIONS.map((a) => (
            <button
              key={a.id}
              onClick={() => setAccent(a.id)}
              className={cn(
                "relative w-12 h-12 rounded-xl transition-all",
                accent === a.id ? "ring-2 ring-offset-2 ring-offset-background scale-105" : "hover:scale-105"
              )}
              style={{ background: a.color, ...(accent === a.id ? { boxShadow: `0 0 0 2px ${a.color}` } : {}) }}
              aria-label={a.id}
            >
              {accent === a.id && <Check className="w-5 h-5 text-white absolute inset-0 m-auto" />}
            </button>
          ))}
        </div>
      </div>

      {/* Logo upload */}
      <div className="space-y-3 mb-6">
        <Label>Logo</Label>
        <button
          onClick={() => logoRef.current?.click()}
          className="w-full rounded-xl border-2 border-dashed border-border p-8 hover:border-primary/60 hover:bg-accent/40 transition-colors text-center"
        >
          <div className="w-12 h-12 rounded-lg bg-muted grid place-items-center mx-auto mb-3">
            <ImageIcon className="w-5 h-5 text-muted-foreground" />
          </div>
          <div className="text-sm font-medium">Click to upload logo</div>
          <div className="text-xs text-muted-foreground mt-1">SVG, PNG or JPG · recommended 240×64</div>
        </button>
        <input
          ref={logoRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={() => toast.success("Logo uploaded")}
        />
      </div>

      {/* Custom domain */}
      <div className="space-y-2 mb-6">
        <Label htmlFor="b-domain">Custom domain</Label>
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-muted-foreground shrink-0" />
          <Input
            id="b-domain"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            className="flex-1"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => toast.success("Domain verified", { description: "DNS records are properly configured." })}
          >
            Verify
          </Button>
        </div>
      </div>

      {/* Remove branding */}
      <div className="flex items-center justify-between rounded-xl border border-border p-4">
        <div className="pr-4">
          <div className="text-sm font-medium flex items-center gap-2">
            Remove FlowWA branding
            <Badge variant="secondary" className="bg-primary/10 text-primary text-[10px]">PRO</Badge>
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">
            Hide "Powered by FlowWA" from your customer-facing widgets.
          </div>
        </div>
        <Switch checked={removeBranding} onCheckedChange={setRemoveBranding} />
      </div>

      <div className="flex justify-end mt-6">
        <Button onClick={() => toast.success("Branding saved")}>
          <Check className="w-4 h-4 mr-1.5" /> Save branding
        </Button>
      </div>
    </Card>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Notifications tab
// ─────────────────────────────────────────────────────────────────────────────

function NotificationsTab() {
  const [prefs, setPrefs] = React.useState<Record<NotifKey, boolean>>({
    browser: true,
    desktop: true,
    email: true,
    digest: false,
    campaignCompletion: true,
    ticketAssigned: true,
    sessionDisconnect: true,
    flowError: false,
  });
  const toggle = (k: NotifKey) => setPrefs((p) => ({ ...p, [k]: !p[k] }));

  return (
    <Card className="p-6">
      <div className="mb-5">
        <h2 className="font-semibold">Notification preferences</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Choose how and when you want to be notified.
        </p>
      </div>
      <div className="space-y-1">
        {NOTIF_ITEMS.map((it, i) => (
          <React.Fragment key={it.key}>
            {i > 0 && <Separator />}
            <div className="flex items-center justify-between py-3.5">
              <div className="flex-1 pr-4">
                <div className="text-sm font-medium">{it.label}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{it.desc}</div>
              </div>
              <Switch checked={prefs[it.key]} onCheckedChange={() => toggle(it.key)} />
            </div>
          </React.Fragment>
        ))}
      </div>
      <div className="flex justify-end mt-5">
        <Button onClick={() => toast.success("Notification preferences saved")}>
          <Check className="w-4 h-4 mr-1.5" /> Save preferences
        </Button>
      </div>
    </Card>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Webhooks tab
// ─────────────────────────────────────────────────────────────────────────────

interface WebhookEntry {
  id: string;
  url: string;
  events: string[];
  enabled: boolean;
}

function WebhooksTab() {
  const [hooks, setHooks] = React.useState<WebhookEntry[]>([
    {
      id: "wh1",
      url: "https://api.acme.com/wh/flowwa",
      events: ["message.received", "session.disconnected"],
      enabled: true,
    },
    {
      id: "wh2",
      url: "https://crm.acme.com/hooks/incoming",
      events: ["ticket.created", "campaign.completed"],
      enabled: false,
    },
  ]);

  const addHook = () =>
    setHooks((h) => [...h, { id: `wh${Date.now()}`, url: "", events: [], enabled: true }]);
  const removeHook = (id: string) => setHooks((h) => h.filter((x) => x.id !== id));
  const updateHook = (id: string, patch: Partial<WebhookEntry>) =>
    setHooks((h) => h.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const toggleEvent = (id: string, eventId: string) =>
    setHooks((h) =>
      h.map((x) => {
        if (x.id !== id) return x;
        const has = x.events.includes(eventId);
        return { ...x, events: has ? x.events.filter((e) => e !== eventId) : [...x.events, eventId] };
      })
    );

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="font-semibold">Webhooks</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Send real-time events to your endpoints.
          </p>
        </div>
        <Button size="sm" onClick={addHook}>
          <Plus className="w-4 h-4 mr-1.5" /> Add webhook
        </Button>
      </div>

      <div className="space-y-4">
        <AnimatePresence initial={false}>
          {hooks.map((h) => (
            <motion.div
              key={h.id}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: EASE }}
              className="overflow-hidden"
            >
              <div className="rounded-xl border border-border p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Link2 className="w-4 h-4 text-muted-foreground shrink-0" />
                  <Input
                    value={h.url}
                    placeholder="https://your-endpoint.com/webhook"
                    onChange={(e) => updateHook(h.id, { url: e.target.value })}
                    className="flex-1 font-mono text-xs"
                  />
                  <Switch
                    checked={h.enabled}
                    onCheckedChange={(v) => updateHook(h.id, { enabled: v })}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="w-8 h-8 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                    onClick={() => removeHook(h.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                <div>
                  <div className="text-xs font-medium text-muted-foreground mb-2">Events</div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {WEBHOOK_EVENTS.map((ev) => (
                      <label key={ev.id} className="flex items-center gap-2 cursor-pointer">
                        <Checkbox
                          checked={h.events.includes(ev.id)}
                          onCheckedChange={() => toggleEvent(h.id, ev.id)}
                        />
                        <span className="text-xs">{ev.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {hooks.length === 0 && (
          <div className="text-center py-8 text-sm text-muted-foreground">
            <Webhook className="w-8 h-8 mx-auto mb-2 opacity-40" />
            No webhooks configured yet. Click &quot;Add webhook&quot; to get started.
          </div>
        )}
      </div>

      {hooks.length > 0 && (
        <div className="flex justify-end mt-5">
          <Button
            onClick={() =>
              toast.success("Webhooks saved", {
                description: `${hooks.filter((h) => h.enabled).length} of ${hooks.length} webhooks active.`,
              })
            }
          >
            <Check className="w-4 h-4 mr-1.5" /> Save webhooks
          </Button>
        </div>
      )}
    </Card>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// API Keys tab
// ─────────────────────────────────────────────────────────────────────────────

interface ApiKey {
  id: string;
  name: string;
  key: string; // full key — only set on newly generated, used for one-time reveal
  masked: string; // fw_••••••••xxxx
  created: string;
  lastUsed: string;
}

function maskKey(full: string) {
  return `fw_••••••••${full.slice(-4)}`;
}

function genKey() {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  const rand = Array.from({ length: 24 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `fw_${rand}`;
}

function ApiKeysTab() {
  const [keys, setKeys] = React.useState<ApiKey[]>([
    { id: "k1", name: "Production server", key: "", masked: "fw_••••••••a1b2", created: "Jan 12, 2025", lastUsed: "2 hours ago" },
    { id: "k2", name: "Zapier integration", key: "", masked: "fw_••••••••c3d4", created: "Dec 3, 2024", lastUsed: "5 days ago" },
    { id: "k3", name: "Analytics export", key: "", masked: "fw_••••••••e5f6", created: "Nov 18, 2024", lastUsed: "3 weeks ago" },
  ]);
  const [revealedKey, setRevealedKey] = React.useState<{ name: string; key: string } | null>(null);
  const [revealedMap, setRevealedMap] = React.useState<Record<string, boolean>>({});

  const generate = () => {
    const full = genKey();
    const newKey: ApiKey = {
      id: `k${Date.now()}`,
      name: `Key ${keys.length + 1}`,
      key: full,
      masked: maskKey(full),
      created: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      lastUsed: "Never",
    };
    setKeys((k) => [newKey, ...k]);
    setRevealedKey({ name: newKey.name, key: full });
    toast.success("API key generated", { description: "Copy it now — you won't see it again." });
  };

  const revoke = (id: string, name: string) => {
    setKeys((k) => k.filter((x) => x.id !== id));
    toast.success(`Key "${name}" revoked`);
  };

  const copy = (text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    toast.success("Copied to clipboard");
  };

  const toggleReveal = (id: string) => setRevealedMap((m) => ({ ...m, [id]: !m[id] }));

  return (
    <>
      <Card className="p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-semibold">API keys</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Use these keys to authenticate API requests.
            </p>
          </div>
          <Button size="sm" onClick={generate}>
            <Plus className="w-4 h-4 mr-1.5" /> Generate new key
          </Button>
        </div>
        <div className="rounded-lg border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="h-9 text-xs">Name</TableHead>
                <TableHead className="h-9 text-xs">Key</TableHead>
                <TableHead className="h-9 text-xs hidden sm:table-cell">Created</TableHead>
                <TableHead className="h-9 text-xs hidden sm:table-cell">Last used</TableHead>
                <TableHead className="h-9 text-xs text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {keys.map((k) => (
                <TableRow key={k.id}>
                  <TableCell className="font-medium text-sm">{k.name}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <code className="text-xs font-mono px-2 py-1 rounded bg-muted">
                        {revealedMap[k.id] && k.key ? k.key : k.masked}
                      </code>
                      {k.key && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-7 h-7"
                          onClick={() => toggleReveal(k.id)}
                          aria-label="Toggle reveal"
                        >
                          {revealedMap[k.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-7 h-7"
                        onClick={() => copy(revealedMap[k.id] && k.key ? k.key : k.masked)}
                        aria-label="Copy"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground hidden sm:table-cell">{k.created}</TableCell>
                  <TableCell className="text-xs text-muted-foreground hidden sm:table-cell">{k.lastUsed}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs"
                      onClick={() => revoke(k.id, k.name)}
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1" /> Revoke
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {keys.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">
                    No API keys yet. Generate one to get started.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* One-time reveal dialog */}
      <Dialog open={!!revealedKey} onOpenChange={(o) => !o && setRevealedKey(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-primary" /> New API key
            </DialogTitle>
            <DialogDescription>
              This is the only time you&apos;ll see this key. Copy it now and store it securely.
            </DialogDescription>
          </DialogHeader>
          {revealedKey && (
            <div className="py-2 space-y-3">
              <div className="text-xs text-muted-foreground">
                Name: <span className="text-foreground font-medium">{revealedKey.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-xs font-mono px-3 py-2.5 rounded-lg bg-muted break-all">
                  {revealedKey.key}
                </code>
                <Button size="icon" variant="outline" onClick={() => copy(revealedKey.key)} aria-label="Copy">
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              <div className="text-xs text-amber-600 dark:text-amber-400 flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <span>Treat this key like a password. Anyone with access can make API calls on your behalf.</span>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setRevealedKey(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Data & Backup tab
// ─────────────────────────────────────────────────────────────────────────────

function DataTab() {
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [confirmText, setConfirmText] = React.useState("");
  const restoreRef = React.useRef<HTMLInputElement>(null);

  const doDelete = () => {
    if (confirmText !== "DELETE") {
      toast.error('Please type "DELETE" to confirm');
      return;
    }
    setDeleteOpen(false);
    setConfirmText("");
    toast.error("Workspace deletion scheduled", {
      description: "Your workspace will be permanently deleted in 30 days.",
    });
  };

  return (
    <>
      <Card className="p-6">
        <div className="mb-5">
          <h2 className="font-semibold">Data export & backup</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Download your data or restore from a backup.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <button
            onClick={() => toast.success("Export started", { description: "You'll receive an email when your data is ready." })}
            className="flex items-start gap-3 rounded-xl border border-border p-4 text-left hover:border-primary/50 hover:bg-accent/40 transition-colors"
          >
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-medium">Export all data</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Download contacts, chats, campaigns, flows as JSON.
              </div>
            </div>
          </button>

          <button
            onClick={() => toast.success("Backup started", { description: "Session state snapshot will be ready shortly." })}
            className="flex items-start gap-3 rounded-xl border border-border p-4 text-left hover:border-primary/50 hover:bg-accent/40 transition-colors"
          >
            <div className="w-9 h-9 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400 grid place-items-center shrink-0">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-medium">Backup sessions</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Create a snapshot of all active WhatsApp sessions.
              </div>
            </div>
          </button>

          <button
            onClick={() => restoreRef.current?.click()}
            className="flex items-start gap-3 rounded-xl border border-border p-4 text-left hover:border-primary/50 hover:bg-accent/40 transition-colors"
          >
            <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 grid place-items-center shrink-0">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-medium">Restore session</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Upload a backup file to restore session state.
              </div>
            </div>
          </button>
          <input
            ref={restoreRef}
            type="file"
            accept=".json,.zip"
            className="hidden"
            onChange={() => toast.success("Restore started", { description: "Reconnecting sessions from backup file." })}
          />
        </div>
      </Card>

      {/* Danger zone */}
      <Card className="p-6 border-rose-500/30 bg-rose-500/[0.03]">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 grid place-items-center shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="flex-1">
            <h2 className="font-semibold text-rose-700 dark:text-rose-400">Danger zone</h2>
            <p className="text-xs text-muted-foreground mt-0.5 mb-4">
              Permanently delete this workspace and all of its data. This action cannot be undone.
            </p>
            <Button variant="destructive" size="sm" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="w-4 h-4 mr-1.5" /> Delete workspace
            </Button>
          </div>
        </div>
      </Card>

      {/* Delete confirm dialog */}
      <Dialog
        open={deleteOpen}
        onOpenChange={(o) => {
          setDeleteOpen(o);
          if (!o) setConfirmText("");
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-4 h-4" /> Delete workspace
            </DialogTitle>
            <DialogDescription>
              This will permanently delete <strong>FlowWA HQ</strong>, all sessions, contacts, campaigns,
              flows and tickets. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2 space-y-2">
            <Label htmlFor="confirm">
              Type <code className="font-mono px-1 py-0.5 rounded bg-muted">DELETE</code> to confirm
            </Label>
            <Input
              id="confirm"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              className="font-mono"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={doDelete} disabled={confirmText !== "DELETE"}>
              <Trash2 className="w-4 h-4 mr-1.5" /> Delete forever
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Appearance tab
// ─────────────────────────────────────────────────────────────────────────────

function AppearanceTab() {
  const { theme, setTheme } = useTheme();
  const [accent, setAccent] = React.useState("emerald");
  const [density, setDensity] = React.useState("comfortable");
  const [reduceMotion, setReduceMotion] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => setMounted(true), []);

  const themes = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
    { id: "system", label: "System", icon: Laptop },
  ];

  return (
    <Card className="p-6">
      <div className="mb-5">
        <h2 className="font-semibold">Appearance</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Customize the look and feel of your workspace.
        </p>
      </div>

      {/* Theme */}
      <div className="space-y-3 mb-6">
        <Label>Theme</Label>
        <div className="grid grid-cols-3 gap-3 max-w-md">
          {themes.map((t) => {
            const Icon = t.icon;
            const isActive = mounted && theme === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTheme(t.id)}
                className={cn(
                  "flex flex-col items-center gap-2 py-4 rounded-xl border-2 transition-all",
                  isActive ? "border-primary bg-primary/5" : "border-border hover:bg-accent/40"
                )}
              >
                <Icon className={cn("w-5 h-5", isActive ? "text-primary" : "text-muted-foreground")} />
                <span className="text-sm font-medium">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Accent color */}
      <div className="space-y-3 mb-6">
        <Label>Accent color</Label>
        <div className="flex gap-3">
          {ACCENT_OPTIONS.map((a) => (
            <button
              key={a.id}
              onClick={() => {
                setAccent(a.id);
                toast.success(`Accent set to ${a.id}`);
              }}
              className={cn(
                "relative w-10 h-10 rounded-lg transition-all",
                accent === a.id && "ring-2 ring-offset-2 ring-offset-background scale-105"
              )}
              style={{ background: a.color, ...(accent === a.id ? { boxShadow: `0 0 0 2px ${a.color}` } : {}) }}
              aria-label={a.id}
            >
              {accent === a.id && <Check className="w-4 h-4 text-white absolute inset-0 m-auto" />}
            </button>
          ))}
        </div>
      </div>

      {/* Density */}
      <div className="space-y-3 mb-6">
        <Label>Density</Label>
        <div className="grid grid-cols-2 gap-3 max-w-md">
          {[
            { id: "comfortable", label: "Comfortable", desc: "More spacing, easier to read" },
            { id: "compact", label: "Compact", desc: "Tighter, see more at once" },
          ].map((d) => (
            <button
              key={d.id}
              onClick={() => {
                setDensity(d.id);
                toast.success(`Density: ${d.label}`);
              }}
              className={cn(
                "text-left p-3 rounded-xl border-2 transition-all",
                density === d.id ? "border-primary bg-primary/5" : "border-border hover:bg-accent/40"
              )}
            >
              <div className="text-sm font-medium">{d.label}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{d.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Reduce motion */}
      <div className="flex items-center justify-between rounded-xl border border-border p-4">
        <div className="pr-4">
          <div className="text-sm font-medium">Reduce motion</div>
          <div className="text-xs text-muted-foreground mt-0.5">
            Minimize animations and transitions.
          </div>
        </div>
        <Switch
          checked={reduceMotion}
          onCheckedChange={(v) => {
            setReduceMotion(v);
            toast.success(v ? "Motion reduced" : "Motion enabled");
          }}
        />
      </div>
    </Card>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Security tab
// ─────────────────────────────────────────────────────────────────────────────

function SecurityTab() {
  const [twoFA, setTwoFA] = React.useState(false);
  const [pw, setPw] = React.useState({ current: "", next: "", confirm: "" });

  const sessions = [
    { id: "s1", device: "MacBook Pro · Chrome", location: "Mumbai, IN", ip: "103.21.x.x", current: true, last: "Active now" },
    { id: "s2", device: "iPhone 15 · FlowWA App", location: "Mumbai, IN", ip: "103.21.x.x", current: false, last: "2 hours ago" },
    { id: "s3", device: "Windows · Edge", location: "Bengaluru, IN", ip: "49.207.x.x", current: false, last: "Yesterday" },
  ];

  const loginHistory = [
    { id: "h1", device: "MacBook Pro · Chrome", ip: "103.21.x.x", location: "Mumbai, IN", time: "Today, 9:42 AM", status: "Success" },
    { id: "h2", device: "iPhone 15 · FlowWA App", ip: "103.21.x.x", location: "Mumbai, IN", time: "Yesterday, 6:18 PM", status: "Success" },
    { id: "h3", device: "Unknown · Chrome", ip: "5.62.x.x", location: "Singapore", time: "Mar 8, 11:02 PM", status: "Blocked" },
    { id: "h4", device: "MacBook Pro · Chrome", ip: "103.21.x.x", location: "Mumbai, IN", time: "Mar 8, 8:30 AM", status: "Success" },
  ];

  const submitPw = () => {
    if (!pw.current || !pw.next || !pw.confirm) {
      toast.error("All fields are required");
      return;
    }
    if (pw.next !== pw.confirm) {
      toast.error("Passwords do not match");
      return;
    }
    if (pw.next.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    setPw({ current: "", next: "", confirm: "" });
    toast.success("Password updated");
  };

  const toggle2FA = (v: boolean) => {
    if (v) {
      // 2FA is "coming soon" — do not enable, just inform the user.
      setTimeout(() => {
        toast.info("Two-factor authentication coming soon", {
          description: "We're putting the finishing touches on 2FA — stay tuned.",
        });
      }, 80);
    } else {
      setTwoFA(false);
    }
  };

  return (
    <>
      {/* 2FA */}
      <Card className="p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-semibold">Two-factor authentication</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Add an extra layer of security to your account.
              </p>
            </div>
          </div>
          <Switch checked={twoFA} onCheckedChange={toggle2FA} />
        </div>
      </Card>

      {/* Active sessions */}
      <Card className="p-6">
        <div className="mb-4">
          <h2 className="font-semibold flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-primary" /> Active sessions
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Devices currently signed in to your account.
          </p>
        </div>
        <div className="space-y-1 max-h-80 overflow-y-auto scroll-thin">
          {sessions.map((s) => (
            <div
              key={s.id}
              className="flex items-center gap-3 py-2.5 px-2 rounded-lg hover:bg-accent/50 transition-colors"
            >
              <div className="w-9 h-9 rounded-lg bg-muted grid place-items-center shrink-0">
                <Monitor className="w-4 h-4 text-muted-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium flex items-center gap-2">
                  <span className="truncate">{s.device}</span>
                  {s.current && (
                    <Badge variant="secondary" className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                      Current
                    </Badge>
                  )}
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {s.location} · {s.ip} · {s.last}
                </div>
              </div>
              {!s.current && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 shrink-0"
                  onClick={() => toast.success("Session revoked")}
                >
                  <LogOut className="w-3.5 h-3.5 mr-1" /> Revoke
                </Button>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* Password change */}
      <Card className="p-6">
        <div className="mb-4">
          <h2 className="font-semibold">Change password</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Use a strong, unique password.
          </p>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="pw-current">Current password</Label>
            <Input
              id="pw-current"
              type="password"
              value={pw.current}
              onChange={(e) => setPw((p) => ({ ...p, current: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pw-new">New password</Label>
            <Input
              id="pw-new"
              type="password"
              value={pw.next}
              onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pw-confirm">Confirm new</Label>
            <Input
              id="pw-confirm"
              type="password"
              value={pw.confirm}
              onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))}
            />
          </div>
        </div>
        <div className="flex justify-end mt-5">
          <Button onClick={submitPw}>
            <Check className="w-4 h-4 mr-1.5" /> Update password
          </Button>
        </div>
      </Card>

      {/* Login history */}
      <Card className="p-6">
        <div className="mb-4">
          <h2 className="font-semibold flex items-center gap-2">
            <History className="w-4 h-4 text-primary" /> Login history
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Recent sign-in activity on your account.
          </p>
        </div>
        <div className="rounded-lg border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="h-9 text-xs">Device</TableHead>
                <TableHead className="h-9 text-xs hidden sm:table-cell">Location</TableHead>
                <TableHead className="h-9 text-xs hidden md:table-cell">IP</TableHead>
                <TableHead className="h-9 text-xs">Time</TableHead>
                <TableHead className="h-9 text-xs text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loginHistory.map((h) => (
                <TableRow key={h.id}>
                  <TableCell className="text-sm">{h.device}</TableCell>
                  <TableCell className="text-xs text-muted-foreground hidden sm:table-cell">{h.location}</TableCell>
                  <TableCell className="text-xs font-mono text-muted-foreground hidden md:table-cell">{h.ip}</TableCell>
                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{h.time}</TableCell>
                  <TableCell className="text-right">
                    <Badge
                      variant="secondary"
                      className={cn(
                        "text-[10px]",
                        h.status === "Success"
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                      )}
                    >
                      {h.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </>
  );
}
