import {
  LayoutDashboard,
  Smartphone,
  Users,
  Send,
  Inbox,
  Workflow,
  Ticket,
  BarChart3,
  Settings,
  Megaphone,
  Wand2,
  type LucideIcon,
} from "lucide-react";
import type { View } from "@/lib/types";

export interface NavItem {
  id: View;
  label: string;
  icon: LucideIcon;
  group: "overview" | "communication" | "automation" | "system";
  shortcut?: string;
  badge?: string;
}

export const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, group: "overview", shortcut: "g d" },
  // { id: "inbox", label: "Chat Inbox", icon: Inbox, group: "communication", shortcut: "g i", badge: "5" },
  { id: "messaging", label: "Bulk Messaging", icon: Send, group: "communication", shortcut: "g m" },
  { id: "campaigns", label: "Campaigns", icon: Megaphone, group: "communication", shortcut: "g c" },
  { id: "flow-studio", label: "Flow Studio", icon: Workflow, group: "automation", shortcut: "g f" },
  { id: "tickets", label: "Tickets", icon: Ticket, group: "automation", shortcut: "g t", badge: "7" },
  { id: "ai-template-builder", label: "AI Template Builder", icon: Wand2, group: "automation", shortcut: "g i" },
  { id: "sessions", label: "WhatsApp Sessions", icon: Smartphone, group: "system", shortcut: "g s" },
  { id: "contacts", label: "Contacts", icon: Users, group: "communication", shortcut: "g n" },
  { id: "analytics", label: "Analytics", icon: BarChart3, group: "system", shortcut: "g a" },
  { id: "settings", label: "Settings", icon: Settings, group: "system", shortcut: "g ," },
];

export const NAV_GROUPS: Record<string, string> = {
  overview: "Overview",
  communication: "Communication",
  automation: "Automation",
  system: "System",
};
