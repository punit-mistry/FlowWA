// FlowWA shared types

export type View =
  | "dashboard"
  | "sessions"
  | "contacts"
  | "messaging"
  | "campaigns"
  | "inbox"
  | "flow-studio"
  | "tickets"
  | "analytics"
  | "settings"
  | "ai-template-builder";

export type SessionStatus =
  | "disconnected"
  | "qr"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "auth_failure"
  | "logged_out";

export interface WhatsAppSession {
  id: string;
  label: string;
  status: SessionStatus;
  phoneNumber?: string;
  pushName?: string;
  avatarUrl?: string;
  about?: string;
  platform?: string;
  battery?: number;
  connectedAt?: string;
  lastSeen?: string;
  qrData?: string;
  liveService?: boolean;
}

export interface Contact {
  id: string;
  name: string;
  phone: string;
  email?: string;
  company?: string;
  tags: string[];
  notes?: string;
  lastMessageAt?: string;
  totalMessages: number;
  optOut: boolean;
  assignedAgent?: string;
  createdAt: string;
}

export type MessageType =
  | "text"
  | "image"
  | "video"
  | "audio"
  | "document"
  | "location"
  | "contact";

export interface ChatMessage {
  id: string;
  chatId: string;
  direction: "inbound" | "outbound";
  type: MessageType;
  body: string;
  mediaUrl?: string;
  fileName?: string;
  status: "sent" | "delivered" | "read" | "failed" | "pending";
  fromMe: boolean;
  createdAt: string;
}

export interface Chat {
  id: string;
  contactId: string;
  contactName: string;
  contactPhone: string;
  avatarColor: string;
  status: "open" | "pending" | "resolved" | "closed";
  pinned: boolean;
  archived: boolean;
  unread: number;
  lastMessage?: string;
  lastMessageAt?: string;
  assignedAgent?: string;
  typing?: boolean;
  messages: ChatMessage[];
}

export type CampaignStatus =
  | "draft"
  | "queued"
  | "running"
  | "paused"
  | "completed"
  | "failed"
  | "cancelled";

export interface CampaignRecipient {
  name: string;
  phone: string;
  email?: string;
  company?: string;
  [key: string]: string | undefined;
}

export interface Campaign {
  id: string;
  name: string;
  message: string;
  mediaUrl?: string;
  mediaType?: string;
  recipientCount: number;
  status: CampaignStatus;
  schedule?: string;
  recurring?: string;
  delayMin: number;
  delayMax: number;
  total: number;
  sent: number;
  delivered: number;
  read: number;
  failed: number;
  createdAt: string;
}

export interface CampaignLog {
  id: string;
  campaignId: string;
  phone: string;
  name?: string;
  status: "pending" | "sent" | "delivered" | "read" | "failed";
  error?: string;
  attempts: number;
  sentAt?: string;
}

export interface FlowNodeData {
  label: string;
  type: string;
  config?: Record<string, unknown>;
}

export interface Flow {
  id: string;
  name: string;
  description?: string;
  status: "draft" | "published" | "archived";
  version: number;
  templateKey?: string;
  runs: number;
  trigger: TriggerConfig;
  updatedAt: string;
  nodes?: unknown[];
  edges?: unknown[];
}

export interface TriggerConfig {
  type:
    | "keyword"
    | "first_message"
    | "every_message"
    | "webhook"
    | "schedule"
    | "api";
  match?: string;
  matchMode?: "contains" | "exact" | "regex" | "starts_with" | "ends_with";
  value?: string;
}

export interface Ticket {
  id: string;
  ticketNo: string;
  subject: string;
  category: string;
  priority: "low" | "normal" | "high" | "urgent";
  status: "open" | "pending" | "resolved" | "closed" | "escalated";
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  description?: string;
  assignedAgent?: string;
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
}

export interface ActivityItem {
  id: string;
  type:
    | "session.connected"
    | "session.disconnected"
    | "campaign.sent"
    | "campaign.failed"
    | "flow.published"
    | "ticket.created"
    | "ticket.resolved"
    | "chat.assigned"
    | "contact.imported";
  message: string;
  meta?: Record<string, unknown>;
  createdAt: string;
}

export interface DashboardStat {
  label: string;
  value: string;
  delta?: number;
  icon: string;
  accent: string;
}
