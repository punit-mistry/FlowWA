"use client";
import "reactflow/dist/style.css";

import * as React from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  Handle,
  Position,
  type Node,
  type Edge,
  type Connection,
  type NodeProps,
  type NodeChange,
  type EdgeChange,
  type OnInit,
  type OnConnect,
  type ReactFlowInstance,
} from "reactflow";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { FlowSimulator } from "@/components/views/flow-simulator";
import {
  Play,
  Zap,
  MessageSquare,
  HelpCircle,
  TextCursorInput,
  ListChecks,
  GitBranch,
  Shuffle,
  Clock,
  Repeat,
  Image as ImageIcon,
  MapPin,
  User,
  Keyboard,
  Webhook,
  Globe,
  Save,
  Pencil,
  PlusCircle,
  Headphones,
  LifeBuoy,
  Bell,
  Mail,
  MessageCircle,
  Square,
  Plus,
  X,
  Search,
  Workflow,
  Trash2,
  ChevronDown,
  ChevronRight,
  ArrowLeft,
  PanelLeft,
  PanelRight,
  Sparkles,
  MoreVertical,
  Rocket,
  CheckCircle2,
  Loader2,
  Utensils,
  Stethoscope,
  UserPlus,
  Star,
  HelpCircle as FaqIcon,
  Package,
  CreditCard,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useApp } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import type { Flow, TriggerConfig } from "@/lib/types";

/* ============================================================================
 * Types & node catalog
 * ========================================================================== */

type NodeCategory =
  | "trigger"
  | "message"
  | "logic"
  | "action"
  | "integration"
  | "end";

interface CustomNodeData {
  type: string;
  label: string;
  config: Record<string, unknown>;
}

interface NodeDef {
  type: string;
  label: string;
  category: NodeCategory;
  icon: LucideIcon;
  description: string;
  defaults: Record<string, unknown>;
}

const NODE_DEFS: NodeDef[] = [
  { type: "start", label: "Start", category: "trigger", icon: Zap, description: "Flow entry point", defaults: {} },
  { type: "message", label: "Message", category: "message", icon: MessageSquare, description: "Send a text message", defaults: { text: "" } },
  { type: "question", label: "Question", category: "message", icon: HelpCircle, description: "Ask & capture a reply", defaults: { text: "", variable: "" } },
  { type: "input", label: "Input", category: "message", icon: TextCursorInput, description: "Wait for user input", defaults: { variable: "", inputType: "text" } },
  { type: "choice", label: "Choice", category: "message", icon: ListChecks, description: "Show menu options", defaults: { options: ["Option 1", "Option 2"] } },
  { type: "media", label: "Media", category: "message", icon: ImageIcon, description: "Send image / video / audio / doc", defaults: { mediaType: "image", url: "", caption: "" } },
  { type: "location", label: "Location", category: "message", icon: MapPin, description: "Send a location pin", defaults: { lat: "", lng: "", name: "" } },
  { type: "contact", label: "Contact", category: "message", icon: User, description: "Send a contact card", defaults: { name: "", phone: "" } },
  { type: "typing", label: "Typing", category: "message", icon: Keyboard, description: "Show typing indicator", defaults: { duration: 2 } },
  { type: "condition", label: "Condition", category: "logic", icon: GitBranch, description: "If / else branch", defaults: { variable: "", operator: "equals", value: "" } },
  { type: "switch", label: "Switch", category: "logic", icon: Shuffle, description: "Branch by value", defaults: { variable: "", cases: ["case1"] } },
  { type: "delay", label: "Delay", category: "logic", icon: Clock, description: "Wait for a duration", defaults: { value: 5, unit: "seconds" } },
  { type: "loop", label: "Loop", category: "logic", icon: Repeat, description: "Iterate N times", defaults: { count: 3, variable: "index" } },
  { type: "saveVar", label: "Save Variable", category: "action", icon: Save, description: "Set a variable value", defaults: { name: "", value: "" } },
  { type: "updateVar", label: "Update Variable", category: "action", icon: Pencil, description: "Update an existing variable", defaults: { name: "", value: "" } },
  { type: "increment", label: "Increment Counter", category: "action", icon: PlusCircle, description: "Counter += 1", defaults: { name: "counter" } },
  { type: "assignAgent", label: "Assign Agent", category: "action", icon: Headphones, description: "Hand off to a human agent", defaults: { agent: "" } },
  { type: "raiseTicket", label: "Raise Ticket", category: "action", icon: LifeBuoy, description: "Create a support ticket", defaults: { subject: "", category: "general", priority: "normal" } },
  { type: "notifyAdmin", label: "Notify Admin", category: "action", icon: Bell, description: "Alert an administrator", defaults: { channel: "email", message: "" } },
  { type: "webhook", label: "Webhook", category: "integration", icon: Webhook, description: "Fire an outbound webhook", defaults: { url: "", method: "POST" } },
  { type: "http", label: "HTTP Request", category: "integration", icon: Globe, description: "Call any REST API", defaults: { method: "GET", url: "", headers: "", body: "" } },
  { type: "email", label: "Email", category: "integration", icon: Mail, description: "Send an email", defaults: { to: "", subject: "", body: "" } },
  { type: "sms", label: "SMS", category: "integration", icon: MessageCircle, description: "Send an SMS", defaults: { to: "", body: "" } },
  { type: "end", label: "End", category: "end", icon: Square, description: "Terminate the flow", defaults: {} },
];

const NODE_DEF_MAP: Record<string, NodeDef> = Object.fromEntries(
  NODE_DEFS.map((d) => [d.type, d])
);

interface CategoryStyle {
  bar: string;
  bg: string;
  text: string;
  ring: string;
  minimap: string;
  hex: string;
}

const CATEGORY_COLORS: Record<NodeCategory, CategoryStyle> = {
  trigger: { bar: "bg-emerald-500", bg: "bg-emerald-500/10", text: "text-emerald-500 dark:text-emerald-400", ring: "ring-emerald-500/20", minimap: "#10b981", hex: "#10b981" },
  message: { bar: "bg-teal-500", bg: "bg-teal-500/10", text: "text-teal-500 dark:text-teal-400", ring: "ring-teal-500/20", minimap: "#14b8a6", hex: "#14b8a6" },
  logic: { bar: "bg-amber-500", bg: "bg-amber-500/10", text: "text-amber-500 dark:text-amber-400", ring: "ring-amber-500/20", minimap: "#f59e0b", hex: "#f59e0b" },
  action: { bar: "bg-violet-500", bg: "bg-violet-500/10", text: "text-violet-500 dark:text-violet-400", ring: "ring-violet-500/20", minimap: "#8b5cf6", hex: "#8b5cf6" },
  integration: { bar: "bg-cyan-500", bg: "bg-cyan-500/10", text: "text-cyan-500 dark:text-cyan-400", ring: "ring-cyan-500/20", minimap: "#06b6d4", hex: "#06b6d4" },
  end: { bar: "bg-rose-500", bg: "bg-rose-500/10", text: "text-rose-500 dark:text-rose-400", ring: "ring-rose-500/20", minimap: "#f43f5e", hex: "#f43f5e" },
};

const PALETTE_GROUPS: { label: string; types: string[] }[] = [
  { label: "Triggers", types: ["start"] },
  { label: "Messages", types: ["message", "question", "input", "choice", "media", "location", "contact", "typing"] },
  { label: "Logic", types: ["condition", "switch", "delay", "loop"] },
  { label: "Actions", types: ["saveVar", "updateVar", "increment", "assignAgent", "raiseTicket", "notifyAdmin", "end"] },
  { label: "Integrations", types: ["webhook", "http", "email", "sms"] },
];

/* ============================================================================
 * Helpers — node / edge factories
 * ========================================================================== */

let _idSeq = 0;
function nextId(prefix: string) {
  _idSeq += 1;
  return `${prefix}-${_idSeq}-${Date.now().toString(36)}`;
}

function makeNode(
  type: string,
  label: string,
  position: { x: number; y: number },
  config?: Record<string, unknown>
): Node {
  const def = NODE_DEF_MAP[type];
  _idSeq += 1;
  return {
    id: `${type}-${_idSeq}`,
    type: "custom",
    position,
    data: {
      type,
      label,
      config: {
        ...JSON.parse(JSON.stringify(def?.defaults ?? {})),
        ...(config ?? {}),
      },
    },
  };
}

function chainEdges(nodes: Node[]): Edge[] {
  const edges: Edge[] = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    edges.push({
      id: `e-${nodes[i].id}-${nodes[i + 1].id}`,
      source: nodes[i].id,
      target: nodes[i + 1].id,
      type: "smoothstep",
      animated: true,
    });
  }
  return edges;
}

function verticalNodes(
  defs: { type: string; label: string; config?: Record<string, unknown> }[],
  opts: { x?: number; startY?: number; gap?: number } = {}
): Node[] {
  const x = opts.x ?? 320;
  const startY = opts.startY ?? 40;
  const gap = opts.gap ?? 140;
  return defs.map((d, i) => makeNode(d.type, d.label, { x, y: startY + i * gap }, d.config));
}

function buildDefaultFlow(): { nodes: Node[]; edges: Edge[] } {
  const nodes = verticalNodes([
    { type: "start", label: "Start" },
    { type: "message", label: "Welcome", config: { text: "Welcome 👋 How may I help?" } },
    { type: "choice", label: "Main Menu", config: { options: ["1 Ticket", "2 Status", "3 Agent"] } },
    { type: "end", label: "End" },
  ]);
  return { nodes, edges: chainEdges(nodes) };
}

/* ============================================================================
 * Templates
 * ========================================================================== */

interface FlowTemplate {
  key: string;
  name: string;
  description: string;
  icon: LucideIcon;
  accent: NodeCategory;
  build: () => { nodes: Node[]; edges: Edge[]; trigger: TriggerConfig };
}

const TEMPLATES: FlowTemplate[] = [
  {
    key: "support-ticket",
    name: "Support Ticket",
    description: "Ask for name, email and issue, then auto-create a ticket with a thank-you summary.",
    icon: LifeBuoy,
    accent: "action",
    build: () => {
      const nodes = verticalNodes([
        { type: "start", label: "Trigger" },
        { type: "input", label: "Ask Name", config: { text: "What's your name?", variable: "user_name", inputType: "text" } },
        { type: "input", label: "Ask Email", config: { text: "What's your email?", variable: "user_email", inputType: "text" } },
        { type: "input", label: "Ask Problem", config: { text: "Please describe your issue", variable: "issue", inputType: "text" } },
        { type: "raiseTicket", label: "Create Ticket", config: { subject: "Support: {{issue}}", category: "support", priority: "normal" } },
        { type: "message", label: "Thank You", config: { text: "Thank you {{user_name}}! Your ticket has been created.\n\n📋 *Summary*\nName: {{user_name}}\nEmail: {{user_email}}\nIssue: {{issue}}\nTicket: {{ticket_id}}\n\nWe'll get back to you soon!" } },
        { type: "end", label: "End" },
      ]);
      return { nodes, edges: chainEdges(nodes), trigger: { type: "keyword", match: "support,help,ticket", matchMode: "contains" } };
    },
  },
  {
    key: "restaurant-booking",
    name: "Restaurant Booking",
    description: "Welcome with options, reservation flow and confirmation with guest count, date, time and name.",
    icon: Utensils,
    accent: "message",
    build: () => {
      const n = (type: string, label: string, x: number, y: number, config?: any) =>
        makeNode(type, label, { x, y }, config);

      const nodes = [
        n("start", "Trigger", 320, 0),
        n("message", "Welcome", 320, 120, { text: "👋 Welcome to Bella Restaurant!\n\nHow can I help you today?" }),
        n("choice", "Options", 320, 260, { text: "Choose an option:", options: ["🍽 Book a Table", "📋 View Menu", "📍 Location", "📞 Contact Us"], variable: "option" }),

        // Route conditions (check number first, then text as fallback)
        n("condition", "Opt = 1?", 80, 440, { variable: "option", operator: "contains", value: "1" }),
        n("condition", "Opt = Book?", 80, 560, { variable: "option", operator: "contains", value: "Book" }),
        n("condition", "Opt = 2?", 320, 440, { variable: "option", operator: "contains", value: "2" }),
        n("condition", "Opt = Menu?", 320, 560, { variable: "option", operator: "contains", value: "Menu" }),
        n("condition", "Opt = 3?", 560, 440, { variable: "option", operator: "contains", value: "3" }),
        n("condition", "Opt = Loc?", 560, 560, { variable: "option", operator: "contains", value: "Loc" }),

        // Booking branch
        n("input", "Guests", 80, 740, { text: "How many guests?", variable: "guests", inputType: "number" }),
        n("input", "Date", 80, 900, { text: "Select your booking date", variable: "date", inputType: "text" }),
        n("input", "Time", 80, 1060, { text: "Choose your preferred time", variable: "time", inputType: "text" }),
        n("input", "Name", 80, 1220, { text: "What's your name?", variable: "name", inputType: "text" }),
        n("choice", "Confirm", 80, 1380, { text: "Confirm your reservation?\n\nGuests: {{guests}}\nDate: {{date}}\nTime: {{time}}\nName: {{name}}", options: ["✅ Confirm", "✏ Edit"], variable: "confirm" }),
        n("condition", "Confirmed?", 80, 1540, { variable: "confirm", operator: "contains", value: "Confirm" }),
        n("message", "Success", 80, 1700, { text: "🎉 Your table has been booked successfully!" }),
        n("end", "End Book", 80, 1860),

        // Other branches
        n("message", "Menu", 320, 740, { text: "🍕 Pizza\n🍝 Pasta\n🥗 Salads\n🍰 Desserts" }),
        n("location", "Location", 560, 740, { lat: "19.0760", lng: "72.8777", name: "Bella Restaurant, Mumbai" }),
        n("message", "Contact", 800, 440, { text: "📞 +91 9876543210\n📧 hello@bella.com" }),
        n("end", "End Menu", 320, 900),
        n("end", "End Loc", 560, 900),
        n("end", "End Contact", 800, 600),
      ];

      const e = (src: number, tgt: number, overrides?: any) => ({
        id: `e-${nodes[src].id}-${nodes[tgt].id}`,
        source: nodes[src].id,
        target: nodes[tgt].id,
        type: "smoothstep" as const,
        animated: true,
        ...overrides,
      });

      const edges = [
        e(0, 1), e(1, 2),
        // Options → first condition chain
        e(2, 3),
        // Book branch: check "1" then "Book" text
        e(3, 9, { sourceHandle: "true" }),
        e(3, 4, { sourceHandle: "false" }),
        e(4, 9, { sourceHandle: "true" }),
        e(4, 5, { sourceHandle: "false" }),
        // Menu branch: check "2" then "Menu" text
        e(5, 17, { sourceHandle: "true" }),
        e(5, 6, { sourceHandle: "false" }),
        e(6, 17, { sourceHandle: "true" }),
        e(6, 7, { sourceHandle: "false" }),
        // Location branch: check "3" then "Loc" text
        e(7, 18, { sourceHandle: "true" }),
        e(7, 8, { sourceHandle: "false" }),
        e(8, 18, { sourceHandle: "true" }),
        e(8, 19, { sourceHandle: "false" }),
        // Booking flow
        e(9, 10), e(10, 11), e(11, 12), e(12, 13),
        e(13, 14),
        e(14, 15, { sourceHandle: "true" }),
        e(14, 9, { sourceHandle: "false" }),
        e(15, 16),
        // End branches
        e(17, 20), e(18, 21), e(19, 22),
      ];

      return { nodes, edges, trigger: { type: "keyword", matchMode: "contains", value: "book" } };
    },
  },
  {
    key: "doctor-appointment",
    name: "Doctor Appointment",
    description: "Clinic scheduling flow — pick department, date and confirm with the patient.",
    icon: Stethoscope,
    accent: "logic",
    build: () => {
      const nodes = verticalNodes([
        { type: "start", label: "Trigger" },
        { type: "message", label: "Greet", config: { text: "Hello! Book your appointment in seconds." } },
        { type: "choice", label: "Department", config: { text: "Which department?", options: ["General", "Cardiology", "Dermatology", "Pediatrics"], variable: "department" } },
        { type: "input", label: "Preferred Date", config: { text: "What date works for you?", variable: "date", inputType: "text" } },
        { type: "input", label: "Patient Name", config: { text: "What's your full name?", variable: "name", inputType: "text" } },
        { type: "saveVar", label: "Store Booking", config: { name: "booking", value: "{{name}} on {{date}}" } },
        { type: "message", label: "Confirmation", config: { text: "Thanks {{name}}, your appointment is confirmed for {{date}}." } },
        { type: "end", label: "End" },
      ]);
      return { nodes, edges: chainEdges(nodes), trigger: { type: "keyword", matchMode: "contains", value: "appointment" } };
    },
  },
  {
    key: "lead-collection",
    name: "Lead Collection",
    description: "Qualify inbound leads with name, email and company, then notify sales.",
    icon: UserPlus,
    accent: "action",
    build: () => {
      const nodes = verticalNodes([
        { type: "start", label: "Trigger" },
        { type: "message", label: "Hook", config: { text: "Hi! Want a personalised demo of FlowWA?" } },
        { type: "input", label: "Name", config: { text: "What's your name?", variable: "name", inputType: "text" } },
        { type: "input", label: "Email", config: { text: "What's your email?", variable: "email", inputType: "email" } },
        { type: "input", label: "Company", config: { text: "What company do you work for?", variable: "company", inputType: "text" } },
        { type: "saveVar", label: "Save Lead", config: { name: "lead", value: "{{name}} <{{email}}>" } },
        { type: "notifyAdmin", label: "Alert Sales", config: { channel: "slack", message: "New lead from {{company}}" } },
        { type: "end", label: "End" },
      ]);
      return { nodes, edges: chainEdges(nodes), trigger: { type: "keyword", matchMode: "contains", value: "demo" } };
    },
  },
  {
    key: "feedback-survey",
    name: "Feedback Survey",
    description: "Collect a 1–5 rating and a comment, then branch on the score.",
    icon: Star,
    accent: "message",
    build: () => {
      const nodes = verticalNodes([
        { type: "start", label: "Trigger" },
        { type: "message", label: "Ask Rating", config: { text: "How did we do? Reply with a number 1–5 ⭐" } },
        { type: "input", label: "Rating", config: { text: "On a scale of 1–5, how satisfied are you?", variable: "rating", inputType: "number" } },
        { type: "input", label: "Comment", config: { text: "Care to share a few words?", variable: "comment", inputType: "text" } },
        { type: "message", label: "Thanks", config: { text: "Thanks for your feedback! 💚 You rated us {{rating}}/5." } },
        { type: "end", label: "End" },
      ]);
      return { nodes, edges: chainEdges(nodes), trigger: { type: "every_message" } };
    },
  },
  {
    key: "faq-bot",
    name: "FAQ Bot",
    description: "Self-service answers for pricing, features and support questions.",
    icon: FaqIcon,
    accent: "trigger",
    build: () => {
      const nodes = verticalNodes([
        { type: "start", label: "Trigger" },
        { type: "message", label: "Greet", config: { text: "Hi! I'm the FlowWA assistant. What can I help with?" } },
        { type: "choice", label: "Topic", config: { text: "Pick a topic:", options: ["Pricing", "Features", "Support", "Talk to human"], variable: "topic" } },
        { type: "message", label: "Answer", config: { text: "Sure! Here's the info you asked for…" } },
        { type: "end", label: "End" },
      ]);
      return { nodes, edges: chainEdges(nodes), trigger: { type: "first_message" } };
    },
  },
  {
    key: "order-tracking",
    name: "Order Tracking",
    description: "Look up a live order status via HTTP and reply with shipping info.",
    icon: Package,
    accent: "integration",
    build: () => {
      const nodes = verticalNodes([
        { type: "start", label: "Trigger" },
        { type: "message", label: "Ask Order ID", config: { text: "Please share your order ID (e.g. ORD-12345)." } },
        { type: "input", label: "Order ID", config: { text: "What's your order ID?", variable: "orderId", inputType: "text" } },
        { type: "message", label: "Status", config: { text: "Your order {{orderId}} is on the way! 🚚" } },
        { type: "end", label: "End" },
      ]);
      return { nodes, edges: chainEdges(nodes), trigger: { type: "keyword", matchMode: "contains", value: "track" } };
    },
  },
  {
    key: "payment-reminder",
    name: "Payment Reminder",
    description: "Scheduled outbound reminder for unpaid invoices with a payment link.",
    icon: CreditCard,
    accent: "end",
    build: () => {
      const nodes = verticalNodes([
        { type: "start", label: "Trigger" },
        { type: "saveVar", label: "Invoice", config: { name: "amount", value: "$49.00" } },
        { type: "message", label: "Reminder", config: { text: "Hi {{contact_name}} 👋 a friendly reminder that your invoice of {{amount}} is due in 2 days. Pay: https://pay.flowwa.app/x" } },
        { type: "delay", label: "Wait", config: { value: 10, unit: "seconds" } },
        { type: "message", label: "Follow-up", config: { text: "Just checking in — did you get a chance to pay {{amount}}?" } },
        { type: "end", label: "End" },
      ]);
      return { nodes, edges: chainEdges(nodes), trigger: { type: "schedule", value: "0 9 * * *" } };
    },
  },
];

/* ============================================================================
 * Custom React Flow node
 * ========================================================================== */

const CustomNode = React.memo(function CustomNode({
  data,
  selected,
}: NodeProps) {
  const d = data as CustomNodeData;
  const def = NODE_DEF_MAP[d.type] ?? NODE_DEFS[0];
  const cat = CATEGORY_COLORS[def.category];
  const Icon = def.icon;
  const isStart = def.type === "start";
  const isEnd = def.type === "end";

  const configPreview = React.useMemo(() => {
    const c = d.config ?? {};
    if (def.type === "message" || def.type === "question") return (c.text as string) || "";
    if (def.type === "choice") return Array.isArray(c.options) ? (c.options as string[]).join(" · ") : "";
    if (def.type === "delay") return `${c.value ?? ""} ${c.unit ?? ""}`.trim();
    if (def.type === "http" || def.type === "webhook") return `${c.method ?? "GET"} ${c.url ?? ""}`.trim();
    if (def.type === "saveVar" || def.type === "updateVar") return c.name ? `${c.name} = ${c.value ?? ""}`.trim() : "";
    if (def.type === "condition") return c.variable ? `${c.variable} ${c.operator ?? ""} ${c.value ?? ""}`.trim() : "";
    if (def.type === "raiseTicket") return c.subject ? `${c.subject}` : "";
    if (def.type === "assignAgent") return c.agent ? `→ ${c.agent}` : "";
    return def.description;
  }, [d.config, def]);

  return (
    <div
      className={cn(
        "relative rounded-xl border bg-card p-3 shadow-sm min-w-[190px] max-w-[240px] transition-all",
        selected ? "ring-2 ring-primary border-primary/40 shadow-md" : "hover:shadow-md hover:border-border"
      )}
    >
      {/* Left accent bar */}
      <div className={cn("absolute left-0 top-0 bottom-0 w-1 rounded-l-xl", cat.bar)} />

      {!isStart && (
        <Handle
          type="target"
          position={Position.Top}
          className="!w-2.5 !h-2.5 !bg-primary !border-2 !border-background"
        />
      )}

      <div className="flex items-center gap-2 pl-1.5">
        <div className={cn("w-7 h-7 rounded-md grid place-items-center shrink-0 ring-1", cat.bg, cat.text, cat.ring)}>
          <Icon className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold leading-none">
            {def.label}
          </div>
          <div className="text-sm font-medium truncate mt-0.5">{d.label || def.label}</div>
        </div>
      </div>

      {configPreview && (
        <div className="mt-2 pl-1.5 text-[11px] text-muted-foreground line-clamp-2 leading-snug">
          {configPreview}
        </div>
      )}

      {!isEnd && (
        <Handle
          type="source"
          position={Position.Bottom}
          className="!w-2.5 !h-2.5 !bg-primary !border-2 !border-background"
        />
      )}
    </div>
  );
});
CustomNode.displayName = "CustomNode";

/* ============================================================================
 * Shared UI atoms
 * ========================================================================== */

function timeAgo(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function statusBadge(status: string) {
  const map: Record<string, { label: string; cls: string }> = {
    draft: { label: "Draft", cls: "bg-muted text-muted-foreground" },
    published: { label: "Published", cls: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
    archived: { label: "Archived", cls: "bg-zinc-500/15 text-zinc-500" },
  };
  const s = map[status] ?? map.draft;
  return <Badge variant="secondary" className={cn("text-[10px] font-semibold", s.cls)}>{s.label}</Badge>;
}

const VAR_SUGGESTIONS = ["name", "phone", "email", "company", "date", "time"];

function VarChips({ onInsert }: { onInsert: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1">
      {VAR_SUGGESTIONS.map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => onInsert(v)}
          className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted hover:bg-accent text-muted-foreground hover:text-foreground transition-colors border border-border"
        >
          {"{{"}{v}{"}}"}
        </button>
      ))}
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <Label className="text-xs font-medium">{label}</Label>
        {hint && <span className="text-[10px] text-muted-foreground">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

/* ============================================================================
 * Node palette (left)
 * ========================================================================== */

function NodePaletteContent({ onDragStart }: { onDragStart: (e: React.DragEvent, type: string) => void }) {
  const [openGroups, setOpenGroups] = React.useState<Record<string, boolean>>(() =>
    Object.fromEntries(PALETTE_GROUPS.map((g) => [g.label, true]))
  );

  return (
    <div className="flex flex-col h-full">
      <div className="h-11 shrink-0 px-4 flex items-center gap-2 border-b border-border">
        <PanelLeft className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm font-semibold">Node Palette</span>
      </div>
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-2 space-y-1">
          {PALETTE_GROUPS.map((group) => {
            const open = openGroups[group.label];
            return (
              <Collapsible
                key={group.label}
                open={open}
                onOpenChange={(v) => setOpenGroups((s) => ({ ...s, [group.label]: v }))}
              >
                <CollapsibleTrigger className="flex items-center w-full px-2 py-1.5 rounded-md hover:bg-accent/60 text-xs font-semibold uppercase tracking-wide text-muted-foreground transition-colors">
                  {open ? <ChevronDown className="w-3.5 h-3.5 mr-1" /> : <ChevronRight className="w-3.5 h-3.5 mr-1" />}
                  <span className="flex-1 text-left">{group.label}</span>
                  <span className="text-[10px] font-normal opacity-70">{group.types.length}</span>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="space-y-1 pt-1 pb-2">
                    {group.types.map((type) => {
                      const def = NODE_DEF_MAP[type];
                      if (!def) return null;
                      const cat = CATEGORY_COLORS[def.category];
                      const Icon = def.icon;
                      return (
                        <div
                          key={type}
                          draggable
                          onDragStart={(e) => onDragStart(e, type)}
                          className="group flex items-center gap-2.5 p-2 rounded-lg border border-border bg-card hover:border-primary/40 hover:bg-accent/40 cursor-grab active:cursor-grabbing transition-all"
                        >
                          <div className={cn("relative w-7 h-7 rounded-md grid place-items-center shrink-0 ring-1", cat.bg, cat.text, cat.ring)}>
                            <Icon className="w-4 h-4" />
                            <div className={cn("absolute -left-1 top-1 bottom-1 w-0.5 rounded-full", cat.bar)} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-medium truncate">{def.label}</div>
                            <div className="text-[10px] text-muted-foreground truncate">{def.description}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            );
          })}
        </div>
      </ScrollArea>
      <div className="shrink-0 p-3 border-t border-border text-[10px] text-muted-foreground leading-relaxed">
        <Sparkles className="w-3 h-3 inline mr-1 text-primary" />
        Drag a node onto the canvas to add it. Connect handles to build the flow.
      </div>
    </div>
  );
}

/* ============================================================================
 * Properties panel (right) — flow-level + per-node config
 * ========================================================================== */

function PropertiesPanelContent({
  node,
  flowName,
  flowDescription,
  flowStatus,
  trigger,
  onLabel,
  onConfig,
  onFlowName,
  onFlowDescription,
  onTrigger,
  onDeleteNode,
}: {
  node: Node | null;
  flowName: string;
  flowDescription: string;
  flowStatus: string;
  trigger: TriggerConfig;
  onLabel: (id: string, label: string) => void;
  onConfig: (id: string, key: string, value: unknown) => void;
  onFlowName: (v: string) => void;
  onFlowDescription: (v: string) => void;
  onTrigger: (t: TriggerConfig) => void;
  onDeleteNode: (id: string) => void;
}) {
  if (!node) {
    return <FlowSettingsPanel
      flowName={flowName}
      flowDescription={flowDescription}
      flowStatus={flowStatus}
      trigger={trigger}
      onFlowName={onFlowName}
      onFlowDescription={onFlowDescription}
      onTrigger={onTrigger}
    />;
  }
  return (
    <NodePropertiesPanel
      node={node}
      trigger={trigger}
      onLabel={onLabel}
      onConfig={onConfig}
      onDelete={onDeleteNode}
      onTrigger={onTrigger}
    />
  );
}

function FlowSettingsPanel({
  flowName,
  flowDescription,
  flowStatus,
  trigger,
  onFlowName,
  onFlowDescription,
  onTrigger,
}: {
  flowName: string;
  flowDescription: string;
  flowStatus: string;
  trigger: TriggerConfig;
  onFlowName: (v: string) => void;
  onFlowDescription: (v: string) => void;
  onTrigger: (t: TriggerConfig) => void;
}) {
  const showKeywordFields = trigger.type === "keyword";
  const showSchedule = trigger.type === "schedule";
  return (
    <div className="flex flex-col h-full">
      <div className="h-11 shrink-0 px-4 flex items-center gap-2 border-b border-border">
        <Workflow className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm font-semibold">Flow Settings</span>
      </div>
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-4 space-y-4">
          <div className="rounded-lg bg-muted/40 border border-border p-2.5 text-[11px] text-muted-foreground leading-relaxed">
            No node selected. Edit flow-level settings below, or click a node to configure it.
          </div>
          <Field label="Flow Name">
            <Input value={flowName} onChange={(e) => onFlowName(e.target.value)} className="h-8 text-sm" />
          </Field>
          <Field label="Description">
            <Textarea value={flowDescription} onChange={(e) => onFlowDescription(e.target.value)} rows={3} className="text-sm resize-none" />
          </Field>
          <Separator />
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Zap className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Trigger</span>
            </div>
            <Field label="Trigger Type">
              <Select value={trigger.type} onValueChange={(v) => onTrigger({ ...trigger, type: v as TriggerConfig["type"] })}>
                <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="keyword">Keyword match</SelectItem>
                  <SelectItem value="first_message">First message</SelectItem>
                  <SelectItem value="every_message">Every message</SelectItem>
                  <SelectItem value="webhook">Webhook</SelectItem>
                  <SelectItem value="schedule">Schedule (cron)</SelectItem>
                  <SelectItem value="api">API call</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            {showKeywordFields && (
              <>
                <Field label="Match Mode">
                  <Select value={trigger.matchMode ?? "contains"} onValueChange={(v) => onTrigger({ ...trigger, matchMode: v as NonNullable<TriggerConfig["matchMode"]> })}>
                    <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="contains">Contains</SelectItem>
                      <SelectItem value="exact">Exact match</SelectItem>
                      <SelectItem value="starts_with">Starts with</SelectItem>
                      <SelectItem value="ends_with">Ends with</SelectItem>
                      <SelectItem value="regex">Regex</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Keyword" hint="comma-separate for multiple">
                  <Input value={trigger.value ?? ""} onChange={(e) => onTrigger({ ...trigger, value: e.target.value })} placeholder="e.g. hi, hello, help" className="h-8 text-sm" />
                </Field>
              </>
            )}
            {showSchedule && (
              <Field label="Cron expression" hint="standard 5-field">
                <Input value={trigger.value ?? ""} onChange={(e) => onTrigger({ ...trigger, value: e.target.value })} placeholder="0 9 * * *" className="h-8 text-sm font-mono" />
              </Field>
            )}
            {trigger.type === "webhook" && (
              <Field label="Webhook URL">
                <Input value={trigger.value ?? ""} onChange={(e) => onTrigger({ ...trigger, value: e.target.value })} placeholder="https://…" className="h-8 text-sm font-mono" />
              </Field>
            )}
            {(trigger.type === "first_message" || trigger.type === "every_message" || trigger.type === "api") && (
              <div className="text-[11px] text-muted-foreground italic">
                This trigger fires automatically — no extra config required.
              </div>
            )}
          </div>
          <Separator />
          <Field label="Status">
            <div className="flex items-center gap-2">{statusBadge(flowStatus)}</div>
          </Field>
        </div>
      </ScrollArea>
    </div>
  );
}

function NodePropertiesPanel({
  node,
  trigger,
  onLabel,
  onConfig,
  onDelete,
  onTrigger,
}: {
  node: Node;
  trigger?: TriggerConfig;
  onLabel: (id: string, label: string) => void;
  onConfig: (id: string, key: string, value: unknown) => void;
  onDelete: (id: string) => void;
  onTrigger?: (t: TriggerConfig) => void;
}) {
  const data = node.data as CustomNodeData;
  const config = (data.config ?? {}) as Record<string, any>;
  const def = NODE_DEF_MAP[data.type] ?? NODE_DEFS[0];
  const cat = CATEGORY_COLORS[def.category];
  const Icon = def.icon;
  const textRef = React.useRef<HTMLTextAreaElement>(null);

  const insertVar = (key: string, varName: string) => {
    const ta = textRef.current;
    const current = (config[key] as string) ?? "";
    if (!ta) {
      onConfig(node.id, key, current + `{{${varName}}}`);
      return;
    }
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const next = current.slice(0, start) + `{{${varName}}}` + current.slice(end);
    onConfig(node.id, key, next);
    requestAnimationFrame(() => {
      ta.focus();
      const pos = start + varName.length + 4;
      ta.selectionStart = ta.selectionEnd = pos;
    });
  };

  const setConfig = (key: string, value: unknown) => onConfig(node.id, key, value);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="h-11 shrink-0 px-4 flex items-center gap-2 border-b border-border">
        <div className={cn("w-4 h-4 rounded grid place-items-center", cat.bg, cat.text)}>
          <Icon className="w-3 h-3" />
        </div>
        <span className="text-sm font-semibold">{def.label} Node</span>
        <Badge variant="secondary" className={cn("ml-auto text-[9px] uppercase", cat.bg, cat.text)}>{def.category}</Badge>
      </div>

      <ScrollArea className="flex-1 min-h-0">
        <div className="p-4 space-y-4">
          <Field label="Title" hint="displayed on the node">
            <Input value={data.label} onChange={(e) => onLabel(node.id, e.target.value)} className="h-8 text-sm" />
          </Field>
          <Separator />

          {/* Type-specific config */}
          {data.type === "message" && (
            <Field label="Message Text">
              <VarChips onInsert={(v) => insertVar("text", v)} />
              <Textarea ref={textRef} value={config.text ?? ""} onChange={(e) => setConfig("text", e.target.value)} rows={5} className="text-sm resize-none mt-2" placeholder="Type the message…" />
            </Field>
          )}

          {data.type === "question" && (
            <>
              <Field label="Question">
                <VarChips onInsert={(v) => insertVar("text", v)} />
                <Textarea ref={textRef} value={config.text ?? ""} onChange={(e) => setConfig("text", e.target.value)} rows={3} className="text-sm resize-none mt-2" placeholder="Ask a question…" />
              </Field>
              <Field label="Save reply to variable">
                <Input value={config.variable ?? ""} onChange={(e) => setConfig("variable", e.target.value)} placeholder="e.g. answer" className="h-8 text-sm font-mono" />
              </Field>
            </>
          )}

          {data.type === "input" && (
            <>
              <Field label="Variable name">
                <Input value={config.variable ?? ""} onChange={(e) => setConfig("variable", e.target.value)} placeholder="e.g. email" className="h-8 text-sm font-mono" />
              </Field>
              <Field label="Input type">
                <Select value={config.inputType ?? "text"} onValueChange={(v) => setConfig("inputType", v)}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text">Text</SelectItem>
                    <SelectItem value="number">Number</SelectItem>
                    <SelectItem value="email">Email</SelectItem>
                    <SelectItem value="phone">Phone</SelectItem>
                    <SelectItem value="date">Date</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </>
          )}

          {data.type === "choice" && (
            <Field label="Options" hint="user picks one">
              <div className="space-y-1.5">
                {(config.options as string[] ?? []).map((opt, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <Input value={opt} onChange={(e) => {
                      const next = [...(config.options as string[])];
                      next[i] = e.target.value;
                      setConfig("options", next);
                    }} className="h-8 text-sm" />
                    <Button size="icon" variant="ghost" className="h-8 w-8 shrink-0 text-muted-foreground hover:text-rose-500" onClick={() => {
                      const next = (config.options as string[]).filter((_, idx) => idx !== i);
                      setConfig("options", next);
                    }}>
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}
                <Button size="sm" variant="outline" className="w-full h-8 text-xs" onClick={() => setConfig("options", [...(config.options as string[]), "New option"])}>
                  <Plus className="w-3.5 h-3.5 mr-1" /> Add option
                </Button>
              </div>
            </Field>
          )}

          {data.type === "media" && (
            <>
              <Field label="Media Type">
                <Select value={config.mediaType ?? "image"} onValueChange={(v) => setConfig("mediaType", v)}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="image">Image</SelectItem>
                    <SelectItem value="video">Video</SelectItem>
                    <SelectItem value="audio">Audio</SelectItem>
                    <SelectItem value="document">Document</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Media URL">
                <Input value={config.url ?? ""} onChange={(e) => setConfig("url", e.target.value)} placeholder="https://…" className="h-8 text-sm font-mono" />
              </Field>
              <Field label="Caption">
                <Textarea value={config.caption ?? ""} onChange={(e) => setConfig("caption", e.target.value)} rows={2} className="text-sm resize-none" />
              </Field>
            </>
          )}

          {data.type === "location" && (
            <>
              <Field label="Name">
                <Input value={config.name ?? ""} onChange={(e) => setConfig("name", e.target.value)} className="h-8 text-sm" />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Latitude">
                  <Input value={config.lat ?? ""} onChange={(e) => setConfig("lat", e.target.value)} className="h-8 text-sm font-mono" />
                </Field>
                <Field label="Longitude">
                  <Input value={config.lng ?? ""} onChange={(e) => setConfig("lng", e.target.value)} className="h-8 text-sm font-mono" />
                </Field>
              </div>
            </>
          )}

          {data.type === "contact" && (
            <>
              <Field label="Contact Name">
                <Input value={config.name ?? ""} onChange={(e) => setConfig("name", e.target.value)} className="h-8 text-sm" />
              </Field>
              <Field label="Phone">
                <Input value={config.phone ?? ""} onChange={(e) => setConfig("phone", e.target.value)} className="h-8 text-sm font-mono" />
              </Field>
            </>
          )}

          {data.type === "typing" && (
            <Field label="Duration (seconds)">
              <Input type="number" min={0} value={config.duration ?? 2} onChange={(e) => setConfig("duration", Number(e.target.value))} className="h-8 text-sm" />
            </Field>
          )}

          {data.type === "condition" && (
            <>
              <Field label="Variable">
                <Input value={config.variable ?? ""} onChange={(e) => setConfig("variable", e.target.value)} placeholder="e.g. rating" className="h-8 text-sm font-mono" />
              </Field>
              <Field label="Operator">
                <Select value={config.operator ?? "equals"} onValueChange={(v) => setConfig("operator", v)}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="equals">equals (=)</SelectItem>
                    <SelectItem value="not_equals">not equals (≠)</SelectItem>
                    <SelectItem value="contains">contains</SelectItem>
                    <SelectItem value="gt">greater than (&gt;)</SelectItem>
                    <SelectItem value="gte">≥</SelectItem>
                    <SelectItem value="lt">less than (&lt;)</SelectItem>
                    <SelectItem value="lte">≤</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Value">
                <Input value={config.value ?? ""} onChange={(e) => setConfig("value", e.target.value)} className="h-8 text-sm" />
              </Field>
              <div className="text-[10px] text-muted-foreground italic">True branch continues down; false branch uses a separate edge labeled “else”.</div>
            </>
          )}

          {data.type === "switch" && (
            <>
              <Field label="Variable">
                <Input value={config.variable ?? ""} onChange={(e) => setConfig("variable", e.target.value)} className="h-8 text-sm font-mono" />
              </Field>
              <Field label="Cases" hint="one branch per case">
                <div className="space-y-1.5">
                  {(config.cases as string[] ?? []).map((c, i) => (
                    <div key={i} className="flex items-center gap-1.5">
                      <Input value={c} onChange={(e) => {
                        const next = [...(config.cases as string[])];
                        next[i] = e.target.value;
                        setConfig("cases", next);
                      }} className="h-8 text-sm font-mono" />
                      <Button size="icon" variant="ghost" className="h-8 w-8 shrink-0 text-muted-foreground hover:text-rose-500" onClick={() => {
                        const next = (config.cases as string[]).filter((_, idx) => idx !== i);
                        setConfig("cases", next);
                      }}>
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                  <Button size="sm" variant="outline" className="w-full h-8 text-xs" onClick={() => setConfig("cases", [...(config.cases as string[]), "new_case"])}>
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add case
                  </Button>
                </div>
              </Field>
            </>
          )}

          {data.type === "delay" && (
            <div className="grid grid-cols-2 gap-2">
              <Field label="Duration">
                <Input type="number" min={0} value={config.value ?? 5} onChange={(e) => setConfig("value", Number(e.target.value))} className="h-8 text-sm" />
              </Field>
              <Field label="Unit">
                <Select value={config.unit ?? "seconds"} onValueChange={(v) => setConfig("unit", v)}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="seconds">Seconds</SelectItem>
                    <SelectItem value="minutes">Minutes</SelectItem>
                    <SelectItem value="hours">Hours</SelectItem>
                    <SelectItem value="days">Days</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>
          )}

          {data.type === "loop" && (
            <>
              <Field label="Iterations">
                <Input type="number" min={1} value={config.count ?? 3} onChange={(e) => setConfig("count", Number(e.target.value))} className="h-8 text-sm" />
              </Field>
              <Field label="Index variable">
                <Input value={config.variable ?? "index"} onChange={(e) => setConfig("variable", e.target.value)} className="h-8 text-sm font-mono" />
              </Field>
            </>
          )}

          {(data.type === "saveVar" || data.type === "updateVar") && (
            <>
              <Field label="Variable name">
                <Input value={config.name ?? ""} onChange={(e) => setConfig("name", e.target.value)} placeholder="e.g. lead_score" className="h-8 text-sm font-mono" />
              </Field>
              <Field label="Value">
                <VarChips onInsert={(v) => insertVar("value", v)} />
                <Input value={config.value ?? ""} onChange={(e) => setConfig("value", e.target.value)} className="h-8 text-sm font-mono mt-2" placeholder="static or {{var}}" />
              </Field>
            </>
          )}

          {data.type === "increment" && (
            <Field label="Counter name">
              <Input value={config.name ?? "counter"} onChange={(e) => setConfig("name", e.target.value)} className="h-8 text-sm font-mono" />
            </Field>
          )}

          {data.type === "assignAgent" && (
            <Field label="Agent">
              <Select value={config.agent ?? ""} onValueChange={(v) => setConfig("agent", v)}>
                <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Select agent…" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="aarav">Aarav Mehta</SelectItem>
                  <SelectItem value="priya">Priya Sharma</SelectItem>
                  <SelectItem value="rohan">Rohan Gupta</SelectItem>
                  <SelectItem value="sara">Sara Lee</SelectItem>
                  <SelectItem value="unassigned">Any available</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          )}

          {data.type === "raiseTicket" && (
            <>
              <Field label="Subject">
                <Input value={config.subject ?? ""} onChange={(e) => setConfig("subject", e.target.value)} className="h-8 text-sm" />
              </Field>
              <Field label="Category">
                <Select value={config.category ?? "general"} onValueChange={(v) => setConfig("category", v)}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">General</SelectItem>
                    <SelectItem value="support">Support</SelectItem>
                    <SelectItem value="billing">Billing</SelectItem>
                    <SelectItem value="technical">Technical</SelectItem>
                    <SelectItem value="sales">Sales</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Priority">
                <Select value={config.priority ?? "normal"} onValueChange={(v) => setConfig("priority", v)}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </>
          )}

          {data.type === "notifyAdmin" && (
            <>
              <Field label="Channel">
                <Select value={config.channel ?? "email"} onValueChange={(v) => setConfig("channel", v)}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="email">Email</SelectItem>
                    <SelectItem value="sms">SMS</SelectItem>
                    <SelectItem value="slack">Slack</SelectItem>
                    <SelectItem value="webhook">Webhook</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Message">
                <VarChips onInsert={(v) => insertVar("message", v)} />
                <Textarea ref={textRef} value={config.message ?? ""} onChange={(e) => setConfig("message", e.target.value)} rows={3} className="text-sm resize-none mt-2" />
              </Field>
            </>
          )}

          {data.type === "webhook" && (
            <>
              <Field label="Method">
                <Select value={config.method ?? "POST"} onValueChange={(v) => setConfig("method", v)}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GET">GET</SelectItem>
                    <SelectItem value="POST">POST</SelectItem>
                    <SelectItem value="PUT">PUT</SelectItem>
                    <SelectItem value="PATCH">PATCH</SelectItem>
                    <SelectItem value="DELETE">DELETE</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="URL">
                <Input value={config.url ?? ""} onChange={(e) => setConfig("url", e.target.value)} placeholder="https://…" className="h-8 text-sm font-mono" />
              </Field>
            </>
          )}

          {data.type === "http" && (
            <>
              <div className="grid grid-cols-[100px_1fr] gap-2">
                <Field label="Method">
                  <Select value={config.method ?? "GET"} onValueChange={(v) => setConfig("method", v)}>
                    <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="GET">GET</SelectItem>
                      <SelectItem value="POST">POST</SelectItem>
                      <SelectItem value="PUT">PUT</SelectItem>
                      <SelectItem value="PATCH">PATCH</SelectItem>
                      <SelectItem value="DELETE">DELETE</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="URL">
                  <Input value={config.url ?? ""} onChange={(e) => setConfig("url", e.target.value)} placeholder="https://api…" className="h-8 text-sm font-mono" />
                </Field>
              </div>
              <Field label="Headers" hint="Key: Value per line">
                <Textarea value={config.headers ?? ""} onChange={(e) => setConfig("headers", e.target.value)} rows={3} className="text-xs font-mono resize-none" placeholder={"Authorization: Bearer …\nContent-Type: application/json"} />
              </Field>
              <Field label="Body">
                <Textarea value={config.body ?? ""} onChange={(e) => setConfig("body", e.target.value)} rows={3} className="text-xs font-mono resize-none" placeholder='{"key":"value"}' />
              </Field>
            </>
          )}

          {data.type === "email" && (
            <>
              <Field label="To">
                <Input value={config.to ?? ""} onChange={(e) => setConfig("to", e.target.value)} className="h-8 text-sm" />
              </Field>
              <Field label="Subject">
                <Input value={config.subject ?? ""} onChange={(e) => setConfig("subject", e.target.value)} className="h-8 text-sm" />
              </Field>
              <Field label="Body">
                <VarChips onInsert={(v) => insertVar("body", v)} />
                <Textarea ref={textRef} value={config.body ?? ""} onChange={(e) => setConfig("body", e.target.value)} rows={4} className="text-sm resize-none mt-2" />
              </Field>
            </>
          )}

          {data.type === "sms" && (
            <>
              <Field label="To">
                <Input value={config.to ?? ""} onChange={(e) => setConfig("to", e.target.value)} className="h-8 text-sm font-mono" />
              </Field>
              <Field label="Message">
                <VarChips onInsert={(v) => insertVar("body", v)} />
                <Textarea ref={textRef} value={config.body ?? ""} onChange={(e) => setConfig("body", e.target.value)} rows={3} className="text-sm resize-none mt-2" />
              </Field>
            </>
          )}

          {data.type === "end" && (
            <div className="rounded-lg bg-muted/40 border border-border p-3 text-[11px] text-muted-foreground leading-relaxed">
              The End node terminates the flow. Connect any terminal branch here.
            </div>
          )}

          {data.type === "start" && trigger && onTrigger && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Zap className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Trigger</span>
              </div>
              <Field label="Trigger Type">
                <Select value={trigger.type} onValueChange={(v) => onTrigger({ ...trigger, type: v as TriggerConfig["type"] })}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="keyword">Keyword match</SelectItem>
                    <SelectItem value="first_message">First message</SelectItem>
                    <SelectItem value="every_message">Every message</SelectItem>
                    <SelectItem value="webhook">Webhook</SelectItem>
                    <SelectItem value="schedule">Schedule (cron)</SelectItem>
                    <SelectItem value="api">API call</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              {trigger.type === "keyword" && (
                <>
                  <Field label="Match Mode">
                    <Select value={trigger.matchMode ?? "contains"} onValueChange={(v) => onTrigger({ ...trigger, matchMode: v as NonNullable<TriggerConfig["matchMode"]> })}>
                      <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="contains">Contains</SelectItem>
                        <SelectItem value="exact">Exact match</SelectItem>
                        <SelectItem value="starts_with">Starts with</SelectItem>
                        <SelectItem value="ends_with">Ends with</SelectItem>
                        <SelectItem value="regex">Regex</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Keyword" hint="comma-separate for multiple">
                    <Input value={trigger.value ?? ""} onChange={(e) => onTrigger({ ...trigger, value: e.target.value })} placeholder="e.g. hi, hello, help" className="h-8 text-sm" />
                  </Field>
                </>
              )}
              {trigger.type === "schedule" && (
                <Field label="Cron expression" hint="standard 5-field">
                  <Input value={trigger.value ?? ""} onChange={(e) => onTrigger({ ...trigger, value: e.target.value })} placeholder="0 9 * * *" className="h-8 text-sm font-mono" />
                </Field>
              )}
              {trigger.type === "webhook" && (
                <Field label="Webhook URL">
                  <Input value={trigger.value ?? ""} onChange={(e) => onTrigger({ ...trigger, value: e.target.value })} placeholder="https://…" className="h-8 text-sm font-mono" />
                </Field>
              )}
              {(trigger.type === "first_message" || trigger.type === "every_message" || trigger.type === "api") && (
                <div className="text-[11px] text-muted-foreground italic">
                  This trigger fires automatically — no extra config required.
                </div>
              )}
            </div>
          )}

          <Separator />
          <Button variant="outline" size="sm" className="w-full text-rose-500 hover:text-rose-600 hover:bg-rose-500/10" onClick={() => onDelete(node.id)}>
            <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Delete node
          </Button>
        </div>
      </ScrollArea>
    </div>
  );
}

/* ============================================================================
 * Flow Gallery
 * ========================================================================== */

function FlowGallery() {
  const { setFlowId } = useApp();
  const [flows, setFlows] = React.useState<Flow[] | null>(null);
  const [creating, setCreating] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");

  const load = React.useCallback(() => {
    fetch("/api/flows")
      .then((r) => r.json())
      .then((d: Flow[]) => setFlows(d))
      .catch(() => {
        toast.error("Failed to load flows");
        setFlows([]);
      });
  }, []);

  React.useEffect(() => { load(); }, [load]);

  const createBlank = async () => {
    setCreating("__blank");
    try {
      const { nodes, edges } = buildDefaultFlow();
      const res = await fetch("/api/flows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Untitled Flow", description: "", nodes, edges, trigger: { type: "first_message" } }),
      });
      if (!res.ok) throw new Error();
      const flow: Flow = await res.json();
      toast.success("New flow created");
      setFlowId(flow.id);
    } catch {
      toast.error("Could not create flow");
    } finally {
      setCreating(null);
    }
  };

  const createFromTemplate = async (tpl: FlowTemplate) => {
    setCreating(tpl.key);
    try {
      const { nodes, edges, trigger } = tpl.build();
      const res = await fetch("/api/flows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: tpl.name, description: tpl.description, nodes, edges, trigger, templateKey: tpl.key }),
      });
      if (!res.ok) throw new Error();
      const flow: Flow = await res.json();
      toast.success(`Created flow from "${tpl.name}"`);
      setFlowId(flow.id);
    } catch {
      toast.error("Could not create flow from template");
    } finally {
      setCreating(null);
    }
  };

  const deleteFlow = async (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      await fetch(`/api/flows/${id}`, { method: "DELETE" });
      toast.success("Flow deleted");
      setFlows((f) => (f ?? []).filter((x) => x.id !== id));
    } catch {
      toast.error("Could not delete flow");
    }
  };

  const filtered = (flows ?? []).filter((f) =>
    f.name.toLowerCase().includes(query.toLowerCase()) ||
    (f.description ?? "").toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="h-full overflow-y-auto scroll-thin">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 grid place-items-center shadow-sm">
                <Workflow className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Flow Studio</h1>
            </div>
            <p className="text-sm text-muted-foreground mt-1.5 ml-[3.1rem]">
              Design visual WhatsApp automation flows — drag, connect and ship in minutes.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search flows…"
                className="h-9 pl-8 w-full sm:w-56"
              />
            </div>
            <Button onClick={createBlank} disabled={creating !== null} className="h-9">
              {creating === "__blank" ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Plus className="w-4 h-4 mr-1.5" />}
              New Flow
            </Button>
          </div>
        </div>

        {/* My flows */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Your Flows</h2>
            {flows && <span className="text-xs text-muted-foreground">{flows.length} total</span>}
          </div>
          {!flows ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="p-5"><Skeleton className="h-28 w-full" /></Card>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <Card className="p-10 text-center border-dashed">
              <Workflow className="w-10 h-10 mx-auto text-muted-foreground/50 mb-3" />
              <p className="text-sm font-medium">{query ? "No flows match your search." : "No flows yet."}</p>
              <p className="text-xs text-muted-foreground mt-1">{query ? "Try a different keyword." : "Create a blank flow or start from a template below."}</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((f, i) => (
                <motion.div
                  key={f.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03, duration: 0.3 }}
                >
                  <Card
                    className="p-5 cursor-pointer hover:border-primary/40 hover:shadow-md transition-all group relative overflow-hidden"
                    onClick={() => setFlowId(f.id)}
                  >
                    <div className="absolute -top-10 -right-10 w-28 h-28 rounded-full bg-primary/5 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="flex items-start justify-between gap-2 relative">
                      <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-500/15 to-teal-500/15 ring-1 ring-emerald-500/20 grid place-items-center shrink-0">
                        <Workflow className="w-4.5 h-4.5 text-emerald-500" />
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {statusBadge(f.status)}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              onClick={(e) => e.stopPropagation()}
                              className="w-6 h-6 rounded grid place-items-center text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                            >
                              <MoreVertical className="w-3.5 h-3.5" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                            <DropdownMenuItem onClick={() => setFlowId(f.id)}>
                              <Workflow className="w-3.5 h-3.5 mr-2" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-rose-500 focus:text-rose-600" onClick={() => deleteFlow(f.id, f.name)}>
                              <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                    <h3 className="font-semibold mt-3 truncate group-hover:text-primary transition-colors">{f.name}</h3>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2 min-h-[2rem]">{f.description || "No description"}</p>
                    <Separator className="my-3" />
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="flex items-center gap-1"><Play className="w-3 h-3" /> {f.runs ?? 0} runs</span>
                      <span>v{f.version}</span>
                      <span>{timeAgo(f.updatedAt)}</span>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </section>

        {/* Templates */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Templates</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Pre-built flows you can use as a starting point.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {TEMPLATES.map((tpl, i) => {
              const cat = CATEGORY_COLORS[tpl.accent];
              const Icon = tpl.icon;
              const busy = creating === tpl.key;
              return (
                <motion.div
                  key={tpl.key}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03, duration: 0.3 }}
                >
                  <Card
                    className="p-4 cursor-pointer hover:border-primary/40 hover:shadow-md transition-all group relative overflow-hidden h-full flex flex-col"
                    onClick={() => !busy && createFromTemplate(tpl)}
                  >
                    <div className={cn("absolute top-0 left-0 right-0 h-0.5", cat.bar)} />
                    <div className="flex items-center gap-2.5">
                      <div className={cn("w-9 h-9 rounded-lg grid place-items-center ring-1", cat.bg, cat.text, cat.ring)}>
                        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Icon className="w-4 h-4" />}
                      </div>
                      <Plus className="w-3.5 h-3.5 text-muted-foreground ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <h3 className="font-semibold text-sm mt-3">{tpl.name}</h3>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-3 flex-1">{tpl.description}</p>
                    <div className={cn("text-[10px] font-semibold uppercase tracking-wide mt-3", cat.text)}>Use template →</div>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

/* ============================================================================
 * Flow Editor
 * ========================================================================== */

function FlowEditor({ flowId, onClose }: { flowId: string; onClose: () => void }) {
  const reactFlowWrapper = React.useRef<HTMLDivElement>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [rfInstance, setRfInstance] = React.useState<ReactFlowInstance | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [publishing, setPublishing] = React.useState(false);
  const [selectedNodeId, setSelectedNodeId] = React.useState<string | null>(null);
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [status, setStatus] = React.useState<"draft" | "published" | "archived">("draft");
  const [trigger, setTrigger] = React.useState<TriggerConfig>({ type: "first_message" });
  const [dirty, setDirty] = React.useState(false);
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [propertiesOpen, setPropertiesOpen] = React.useState(false);
  const [simulatorOpen, setSimulatorOpen] = React.useState(false);
  const initialFitDone = React.useRef(false);

  const nodeTypes = React.useMemo(() => ({ custom: CustomNode }), []);

  /* Load flow */
  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/flows/${flowId}`)
      .then((r) => r.json())
      .then((f: Flow) => {
        if (cancelled) return;
        setName(f.name);
        setDescription(f.description ?? "");
        setStatus(f.status);
        setTrigger(f.trigger ?? { type: "first_message" });
        const loadedNodes: Node[] = (f.nodes as Node[] ?? []).map((n: any) => ({
          ...n,
          type: "custom",
          position: n.position ?? { x: 0, y: 0 },
          data: {
            kind: n.data?.kind ?? n.data?.type ?? "message",
            type: n.data?.type ?? n.data?.kind ?? "message",
            label: n.data?.label ?? n.data?.title ?? "Node",
            title: n.data?.title ?? n.data?.label ?? "Node",
            actionType: n.data?.actionType,
            config: n.data?.config ?? {},
          },
        }));
        const loadedEdges: Edge[] = (f.edges as Edge[] ?? []).map((e: any) => ({
          ...e,
          type: e.type ?? "smoothstep",
          animated: e.animated ?? true,
        }));
        setNodes(loadedNodes);
        setEdges(loadedEdges);
        setDirty(false);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        toast.error("Could not load flow");
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [flowId, setNodes, setEdges]);

  /* Fit view once nodes load */
  React.useEffect(() => {
    if (rfInstance && nodes.length > 0 && !initialFitDone.current) {
      const t = setTimeout(() => {
        rfInstance.fitView({ padding: 0.25, duration: 400 });
        initialFitDone.current = true;
      }, 60);
      return () => clearTimeout(t);
    }
  }, [rfInstance, nodes]);

  /* Mark dirty on changes */
  const handleNodesChange = React.useCallback((changes: NodeChange[]) => {
    onNodesChange(changes);
    if (changes.some((c) => c.type === "position" && c.dragging === false) || changes.some((c) => c.type === "remove")) {
      setDirty(true);
    }
  }, [onNodesChange]);

  const handleEdgesChange = React.useCallback((changes: EdgeChange[]) => {
    onEdgesChange(changes);
    if (changes.some((c) => c.type === "remove")) setDirty(true);
  }, [onEdgesChange]);

  const onConnect: OnConnect = React.useCallback((c: Connection) => {
    setEdges((eds) => addEdge({ ...c, type: "smoothstep", animated: true }, eds));
    setDirty(true);
  }, [setEdges]);

  /* Selection */
  const onSelectionChange = React.useCallback(({ nodes: sel }: { nodes: Node[] }) => {
    setSelectedNodeId(sel.length === 1 ? sel[0].id : null);
  }, []);

  const selectedNode = React.useMemo(
    () => (selectedNodeId ? nodes.find((n) => n.id === selectedNodeId) ?? null : null),
    [selectedNodeId, nodes]
  );

  /* DnD */
  const onDragStart = React.useCallback((e: React.DragEvent, type: string) => {
    e.dataTransfer.setData("application/reactflow", type);
    e.dataTransfer.effectAllowed = "move";
  }, []);

  const onDragOver = React.useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = React.useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const type = e.dataTransfer.getData("application/reactflow");
    if (!type) return;
    const def = NODE_DEF_MAP[type];
    if (!def) return;
    const wrapper = reactFlowWrapper.current;
    if (!wrapper || !rfInstance) return;
    const bounds = wrapper.getBoundingClientRect();
    const position = rfInstance.project({
      x: e.clientX - bounds.left,
      y: e.clientY - bounds.top,
    });
    const id = nextId(type);
    const newNode: Node = {
      id,
      type: "custom",
      position,
      data: {
        type: def.type,
        label: def.label,
        config: JSON.parse(JSON.stringify(def.defaults)),
      },
      selected: true,
    };
    setNodes((nds) => [...nds.map((n) => ({ ...n, selected: false })), newNode]);
    setSelectedNodeId(id);
    setDirty(true);
  }, [rfInstance, setNodes]);

  /* Mutators */
  const updateNodeLabel = React.useCallback((id: string, label: string) => {
    setNodes((nds) => nds.map((n) => (n.id === id ? { ...n, data: { ...(n.data as CustomNodeData), label } } : n)));
    setDirty(true);
  }, [setNodes]);

  const updateNodeConfig = React.useCallback((id: string, key: string, value: unknown) => {
    setNodes((nds) => nds.map((n) => {
      if (n.id !== id) return n;
      const data = n.data as CustomNodeData;
      return { ...n, data: { ...data, config: { ...(data.config ?? {}), [key]: value } } };
    }));
    setDirty(true);
  }, [setNodes]);

  const deleteNode = React.useCallback((id: string) => {
    setNodes((nds) => nds.filter((n) => n.id !== id));
    setEdges((eds) => eds.filter((e) => e.source !== id && e.target !== id));
    setSelectedNodeId(null);
    setDirty(true);
  }, [setNodes, setEdges]);

  /* Save / publish */
  const serialize = React.useCallback(() => ({
    name,
    description,
    nodes: JSON.parse(JSON.stringify(nodes)) as Node[],
    edges: JSON.parse(JSON.stringify(edges)) as Edge[],
    trigger,
    status,
  }), [name, description, nodes, edges, trigger, status]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/flows/${flowId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(serialize()),
      });
      if (!res.ok) throw new Error();
      const f: Flow = await res.json();
      setStatus(f.status);
      setDirty(false);
      toast.success("Flow saved", { description: `Version ${f.version}` });
    } catch {
      toast.error("Could not save flow");
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      const res = await fetch(`/api/flows/${flowId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...serialize(), status: "published" }),
      });
      if (!res.ok) throw new Error();
      const f: Flow = await res.json();
      setStatus("published");
      setDirty(false);
      toast.success("Flow published 🚀", { description: "Live for incoming conversations." });
    } catch {
      toast.error("Could not publish flow");
    } finally {
      setPublishing(false);
    }
  };

  const handleRunTest = () => {
    if (nodes.length === 0) {
      toast.error("No nodes to test", { description: "Add some nodes to the canvas first." });
      return;
    }
    setSimulatorOpen(true);
  };

  const handleClose = () => {
    if (dirty && !window.confirm("You have unsaved changes. Leave without saving?")) return;
    onClose();
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      await fetch(`/api/flows/${flowId}`, { method: "DELETE" });
      toast.success("Flow deleted");
      onClose();
    } catch {
      toast.error("Could not delete flow");
    }
  };

  const paletteProps = { onDragStart };
  const propertiesProps = {
    node: selectedNode,
    flowName: name,
    flowDescription: description,
    flowStatus: status,
    trigger,
    onLabel: updateNodeLabel,
    onConfig: updateNodeConfig,
    onFlowName: (v: string) => { setName(v); setDirty(true); },
    onFlowDescription: (v: string) => { setDescription(v); setDirty(true); },
    onTrigger: (t: TriggerConfig) => { setTrigger(t); setDirty(true); },
    onDeleteNode: deleteNode,
  };

  if (loading) return <EditorSkeleton />;

  return (
    <div className="h-full flex flex-col bg-background overflow-hidden">
      {/* Top bar */}
      <div className="shrink-0 h-14 border-b border-border bg-card/40 backdrop-blur flex items-center gap-2 px-2.5 sm:px-3">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0" onClick={handleClose}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Back to gallery</TooltipContent>
        </Tooltip>

        <Separator orientation="vertical" className="h-6 mx-0.5" />

        {/* Mobile palette toggle */}
        <Button variant="outline" size="icon" className="h-9 w-9 lg:hidden shrink-0" onClick={() => setPaletteOpen(true)}>
          <PanelLeft className="w-4 h-4" />
        </Button>

        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Input
            value={name}
            onChange={(e) => { setName(e.target.value); setDirty(true); }}
            className="h-9 text-sm font-semibold border-transparent hover:border-border focus-visible:border-border bg-transparent max-w-[260px] sm:max-w-sm"
          />
          <div className="hidden sm:flex items-center gap-1.5">
            {statusBadge(status)}
            <AnimatePresence>
              {dirty && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="flex items-center gap-1 text-[10px] font-medium text-amber-500 dark:text-amber-400"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  Unsaved
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Mobile properties toggle */}
        <Button variant="outline" size="icon" className="h-9 w-9 xl:hidden shrink-0" onClick={() => setPropertiesOpen(true)}>
          <PanelRight className="w-4 h-4" />
        </Button>

        <div className="flex items-center gap-1.5 shrink-0">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="sm" className="h-9 hidden sm:flex" onClick={handleRunTest}>
                  <Play className="w-3.5 h-3.5 mr-1.5" /> Test
                </Button>
              </TooltipTrigger>
              <TooltipContent>Run a test execution</TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <Button variant="outline" size="sm" className="h-9" onClick={handleSave} disabled={saving || !dirty}>
            {saving ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-1.5" />}
            Save
          </Button>
          <Button size="sm" className="h-9 bg-emerald-600 hover:bg-emerald-700 text-white" onClick={handlePublish} disabled={publishing}>
            {publishing ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Rocket className="w-3.5 h-3.5 mr-1.5" />}
            Publish
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleRunTest}>
                <Play className="w-3.5 h-3.5 mr-2" /> Run test
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleSave} disabled={saving || !dirty}>
                <Save className="w-3.5 h-3.5 mr-2" /> Save changes
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-rose-500 focus:text-rose-600" onClick={handleDelete}>
                <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete flow
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 flex">
        {/* Palette (inline on lg) */}
        <aside className="hidden lg:flex w-60 shrink-0 border-r border-border bg-card/30 flex-col">
          <NodePaletteContent {...paletteProps} />
        </aside>

        {/* Canvas */}
        <div
          ref={reactFlowWrapper}
          className="flex-1 min-w-0 relative bg-background"
          onDrop={onDrop}
          onDragOver={onDragOver}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={handleNodesChange}
            onEdgesChange={handleEdgesChange}
            onConnect={onConnect}
            onInit={setRfInstance}
            onSelectionChange={onSelectionChange}
            snapToGrid
            snapGrid={[16, 16]}
            deleteKeyCode={["Backspace", "Delete"]}
            fitView
            fitViewOptions={{ padding: 0.25 }}
            defaultEdgeOptions={{ type: "smoothstep", animated: true }}
            className="absolute inset-0 bg-background"
            proOptions={{ hideAttribution: true }}
          >
            <Background gap={16} size={1.5} color="var(--muted-foreground)" className="opacity-30" />
            <Controls className="!shadow-md" />
            <MiniMap
              pannable
              zoomable
              nodeColor={(n) => {
                const t = (n.data as CustomNodeData | undefined)?.type;
                const def = t ? NODE_DEF_MAP[t] : undefined;
                return def ? CATEGORY_COLORS[def.category].minimap : "#94a3b8";
              }}
              nodeStrokeWidth={2}
              maskColor="color-mix(in oklch, var(--background) 70%, transparent)"
              className="!bg-card"
            />
          </ReactFlow>

          {/* Empty state overlay */}
          {nodes.length === 0 && (
            <div className="absolute inset-0 grid place-items-center pointer-events-none">
              <div className="text-center max-w-xs">
                <div className="w-14 h-14 rounded-2xl bg-muted/60 grid place-items-center mx-auto mb-3">
                  <Workflow className="w-7 h-7 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium">Your canvas is empty</p>
                <p className="text-xs text-muted-foreground mt-1">Drag a node from the palette on the left to begin building your flow.</p>
              </div>
            </div>
          )}
        </div>

        {/* Properties (inline on xl) */}
        <aside className="hidden xl:flex w-80 shrink-0 border-l border-border bg-card/30 flex-col">
          <PropertiesPanelContent {...propertiesProps} />
        </aside>
      </div>

      {/* Mobile palette sheet */}
      <Sheet open={paletteOpen} onOpenChange={setPaletteOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetHeader className="sr-only"><SheetTitle>Node Palette</SheetTitle></SheetHeader>
          <NodePaletteContent {...paletteProps} />
        </SheetContent>
      </Sheet>

      {/* Mobile properties sheet */}
      <Sheet open={propertiesOpen} onOpenChange={setPropertiesOpen}>
        <SheetContent side="right" className="w-80 p-0">
          <SheetHeader className="sr-only"><SheetTitle>Properties</SheetTitle></SheetHeader>
          <PropertiesPanelContent {...propertiesProps} />
        </SheetContent>
      </Sheet>

      {/* Flow simulator — test the flow as a WhatsApp conversation */}
      <FlowSimulator
        open={simulatorOpen}
        onOpenChange={setSimulatorOpen}
        nodes={nodes as any[]}
        edges={edges as any[]}
        trigger={trigger}
        flowName={name}
      />
    </div>
  );
}

/* ============================================================================
 * Skeleton
 * ========================================================================== */

function EditorSkeleton() {
  return (
    <div className="h-full flex flex-col bg-background overflow-hidden">
      <div className="shrink-0 h-14 border-b border-border flex items-center gap-2 px-3">
        <Skeleton className="h-9 w-9 rounded-md" />
        <Skeleton className="h-9 w-48 rounded-md" />
        <div className="flex-1" />
        <Skeleton className="h-9 w-20 rounded-md" />
        <Skeleton className="h-9 w-24 rounded-md" />
      </div>
      <div className="flex-1 min-h-0 flex">
        <div className="hidden lg:flex w-60 shrink-0 border-r border-border p-3 flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}
        </div>
        <div className="flex-1 relative">
          <Skeleton className="absolute inset-0 rounded-none" />
          <div className="absolute inset-0 grid place-items-center">
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
          </div>
        </div>
        <div className="hidden xl:flex w-80 shrink-0 border-l border-border p-4 flex-col gap-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * Root view
 * ========================================================================== */

export function FlowStudioView() {
  const { flowId, setFlowId } = useApp();

  if (flowId === null) return <FlowGallery />;
  return <FlowEditor flowId={flowId} onClose={() => setFlowId(null)} />;
}
