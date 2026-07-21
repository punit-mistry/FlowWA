import { db } from "@/lib/db";

// Helper to parse JSON fields safely
export function json<T>(v: string | null | undefined, fallback: T): T {
  if (!v) return fallback;
  try { return JSON.parse(v) as T; } catch { return fallback; }
}

// Serialize a DB contact to API shape
export function serializeContact(c: any) {
  return {
    id: c.id,
    name: c.name,
    phone: c.phone,
    email: c.email,
    company: c.company,
    tags: json<string[]>(c.tags, []),
    notes: c.notes,
    lastMessageAt: c.lastMessageAt?.toISOString(),
    totalMessages: c.totalMessages,
    optOut: c.optOut,
    assignedAgent: c.user?.name ?? null,
    createdAt: c.createdAt.toISOString(),
  };
}

export function serializeChat(ch: any) {
  return {
    id: ch.id,
    contactId: ch.contactId,
    contactName: ch.contact?.name ?? "Unknown",
    contactPhone: ch.contact?.phone ?? "",
    status: ch.status,
    pinned: ch.pinned,
    archived: ch.archived,
    unread: ch.unread,
    lastMessage: ch.lastMessage,
    lastMessageAt: ch.lastMessageAt?.toISOString(),
    assignedAgent: ch.assigned?.name ?? null,
  };
}

export function serializeCampaign(c: any) {
  return {
    id: c.id,
    name: c.name,
    message: c.message,
    mediaUrl: c.mediaUrl,
    mediaType: c.mediaType,
    recipientCount: c.total,
    status: c.status,
    schedule: c.schedule,
    recurring: c.recurring,
    delayMin: c.delayMin,
    delayMax: c.delayMax,
    total: c.total,
    sent: c.sent,
    delivered: c.delivered,
    read: c.read,
    failed: c.failed,
    createdAt: c.createdAt.toISOString(),
  };
}

export function serializeFlow(f: any) {
  return {
    id: f.id,
    name: f.name,
    description: f.description,
    status: f.status,
    version: f.version,
    templateKey: f.templateKey,
    runs: f.runs,
    trigger: json(f.trigger, { type: "first_message" }),
    nodes: json(f.nodes, []),
    edges: json(f.edges, []),
    updatedAt: f.updatedAt.toISOString(),
  };
}

export function serializeTicket(t: any) {
  return {
    id: t.id,
    ticketNo: t.ticketNo,
    subject: t.subject,
    category: t.category,
    priority: t.priority,
    status: t.status,
    contactName: t.contactName,
    contactEmail: t.contactEmail,
    contactPhone: t.contactPhone,
    description: t.description,
    assignedAgent: t.assigned?.name ?? null,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
    closedAt: t.closedAt?.toISOString(),
  };
}

export function serializeActivity(a: any) {
  return {
    id: a.id,
    type: a.type,
    message: a.message,
    meta: json(a.meta, {}),
    createdAt: a.createdAt.toISOString(),
  };
}

export function serializeAITemplate(t: any) {
  return {
    id: t.id,
    name: t.name,
    message: t.message,
    variables: json<string[]>(t.variables, []),
    industry: t.industry,
    purpose: t.purpose,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  };
}

export { db };
