import { db } from "@/lib/db";

const WA_SERVICE = "http://127.0.0.1:3002";

interface FlowNode {
  id: string;
  type: string;
  data: {
    type: string;
    label: string;
    config: Record<string, any>;
  };
}

interface FlowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  label?: string;
}

interface FlowContext {
  chatId: string;
  contact: { id: string; name: string; phone: string };
  message: string;
  sessionId: string;
  fromJid?: string;
  phoneNum?: string;
}

export async function executeFlow(flow: any, ctx: FlowContext) {
  const nodes: FlowNode[] = JSON.parse(flow.nodes || "[]");
  const edges: FlowEdge[] = JSON.parse(flow.edges || "[]");

  if (nodes.length === 0) return;

  console.log(`[flow-engine] executing flow "${flow.name}" for session ${ctx.sessionId}, contact phone: ${ctx.contact.phone}`);

  const nodeMap = new Map<string, FlowNode>();
  nodes.forEach((n) => nodeMap.set(n.id, n));

  const edgesFrom = new Map<string, FlowEdge[]>();
  edges.forEach((e) => {
    const arr = edgesFrom.get(e.source) ?? [];
    arr.push(e);
    edgesFrom.set(e.source, arr);
  });

  const startNode = nodes.find((n) => n.data.type === "start") ?? nodes[0];
  if (!startNode) return;

  const vars: Record<string, string> = {
    contact_name: ctx.contact.name,
    contact_phone: ctx.contact.phone,
    message: ctx.message || "",
  };

  // Update runs counter
  try {
    await db.flow.update({ where: { id: flow.id }, data: { runs: { increment: 1 } } });
  } catch {}

  // Log activity
  try {
    await db.activityLog.create({
      data: {
        workspaceId: (await db.workspace.findFirst())?.id ?? "",
        type: "flow.published",
        message: `Flow "${flow.name}" triggered`,
        meta: JSON.stringify({ flowId: flow.id, chatId: ctx.chatId }),
      },
    });
  } catch {}

  const visited = new Set<string>();

  async function executeFrom(nodeId: string) {
    if (visited.has(nodeId)) return;
    visited.add(nodeId);

    const node = nodeMap.get(nodeId);
    if (!node) return;

    const { type, config } = node.data;

    switch (type) {
      case "start": {
        const next = edgesFrom.get(nodeId)?.[0]?.target;
        if (next) await executeFrom(next);
        return;
      }

      case "message": {
        const text = interpolate(String(config.text ?? ""), vars);
        const target = ctx.fromJid || ctx.phoneNum || ctx.contact.phone;
        await sendWhatsApp(ctx.sessionId, target, text);
        const next = edgesFrom.get(nodeId)?.[0]?.target;
        if (next) await executeFrom(next);
        return;
      }

      case "raiseTicket": {
        const ticket = await createTicket(ctx, config, flow.id, vars);
        vars.ticket_id = ticket.ticketNo;
        vars.ticket_subject = ticket.subject;
        const next = edgesFrom.get(nodeId)?.[0]?.target;
        if (next) await executeFrom(next);
        return;
      }

      case "condition": {
        const varValue = vars[config.variable ?? ""] ?? "";
        const targetValue = String(config.value ?? "");
        const operator = config.operator ?? "equals";
        let match = false;
        switch (operator) {
          case "equals": match = varValue === targetValue; break;
          case "not_equals": match = varValue !== targetValue; break;
          case "contains": match = varValue.includes(targetValue); break;
          case "gt": match = Number(varValue) > Number(targetValue); break;
          case "gte": match = Number(varValue) >= Number(targetValue); break;
          case "lt": match = Number(varValue) < Number(targetValue); break;
          case "lte": match = Number(varValue) <= Number(targetValue); break;
        }
        const outEdges = edgesFrom.get(nodeId) ?? [];
        const trueEdge = outEdges.find((e) => e.sourceHandle === "true" || (!e.sourceHandle && e.label !== "else"));
        const falseEdge = outEdges.find((e) => e.sourceHandle === "false" || e.label === "else");
        const next = match ? (trueEdge?.target ?? falseEdge?.target) : (falseEdge?.target ?? trueEdge?.target);
        if (next) await executeFrom(next);
        return;
      }

      case "delay": {
        const value = Number(config.value ?? config.duration ?? 1);
        const unit = config.unit ?? "seconds";
        const ms = unit === "minutes" ? value * 60000 : unit === "hours" ? value * 3600000 : value * 1000;
        await sleep(Math.min(ms, 10000)); // cap at 10s for safety
        const next = edgesFrom.get(nodeId)?.[0]?.target;
        if (next) await executeFrom(next);
        return;
      }

      case "saveVar":
      case "updateVar": {
        const name = config.name ?? "";
        const rawValue = String(config.value ?? "");
        vars[name] = interpolate(rawValue, vars);
        const next = edgesFrom.get(nodeId)?.[0]?.target;
        if (next) await executeFrom(next);
        return;
      }

      case "increment": {
        const name = config.name ?? "counter";
        vars[name] = String((Number(vars[name]) || 0) + 1);
        const next = edgesFrom.get(nodeId)?.[0]?.target;
        if (next) await executeFrom(next);
        return;
      }

      case "assignAgent": {
        // Assign agent to chat - just logs for now
        try {
          await db.chat.update({ where: { id: ctx.chatId }, data: { status: "pending" } });
        } catch {}
        const next = edgesFrom.get(nodeId)?.[0]?.target;
        if (next) await executeFrom(next);
        return;
      }

      case "notifyAdmin": {
        // Notify via activity log
        try {
          await db.activityLog.create({
            data: {
              workspaceId: (await db.workspace.findFirst())?.id ?? "",
              type: "chat.assigned",
              message: interpolate(String(config.message ?? ""), vars),
              meta: JSON.stringify({ chatId: ctx.chatId }),
            },
          });
        } catch {}
        const next = edgesFrom.get(nodeId)?.[0]?.target;
        if (next) await executeFrom(next);
        return;
      }

      case "question":
      case "input": {
        const text = interpolate(String(config.text ?? ""), vars);
        const target = ctx.fromJid || ctx.phoneNum || ctx.contact.phone;
        await sendWhatsApp(ctx.sessionId, target, text);
        const next = edgesFrom.get(nodeId)?.[0]?.target;
        if (next) await executeFrom(next);
        return;
      }

      case "choice": {
        const text = interpolate(String(config.text ?? ""), vars);
        const target = ctx.fromJid || ctx.phoneNum || ctx.contact.phone;
        await sendWhatsApp(ctx.sessionId, target, text);
        const next = edgesFrom.get(nodeId)?.[0]?.target;
        if (next) await executeFrom(next);
        return;
      }

      case "typing": {
        // Typing indicator is client-side only, just pass through
        const next = edgesFrom.get(nodeId)?.[0]?.target;
        if (next) await executeFrom(next);
        return;
      }

      case "end":
        return;

      default:
        // Unknown node type - skip to next
        const next = edgesFrom.get(nodeId)?.[0]?.target;
        if (next) await executeFrom(next);
        return;
    }
  }

  await executeFrom(startNode.id);
}

function interpolate(text: string, vars: Record<string, string>): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`);
}

async function sendWhatsApp(sessionId: string, to: string, message: string) {
  if (!to) { console.log(`[flow-engine] cannot send: empty target`); return; }
  try {
    const res = await fetch(`${WA_SERVICE}/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, to, message }),
      signal: AbortSignal.timeout(100000),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      console.log(`[flow-engine] send failed: HTTP ${res.status} ${data.error || ""}`);
    }
  } catch (e: any) {
    console.log(`[flow-engine] send error: ${e?.message}`);
  }
}

async function createTicket(ctx: FlowContext, config: Record<string, any>, flowId: string, vars: Record<string, string>) {
  const subject = interpolate(String(config.subject ?? "Support Request"), vars);
  const category = config.category ?? "general";
  const priority = config.priority ?? "normal";
  const count = await db.ticket.count();
  const ticket = await db.ticket.create({
    data: {
      workspaceId: (await db.workspace.findFirst())?.id ?? "",
      chatId: ctx.chatId,
      flowId,
      ticketNo: `TKT-${String(count + 101).padStart(6, "0")}`,
      subject,
      category,
      priority,
      status: "open",
      contactName: ctx.contact.name,
      contactPhone: ctx.contact.phone,
      description: ctx.message,
      notes: JSON.stringify([]),
      history: JSON.stringify([{ at: new Date().toISOString(), action: "created", by: "flow" }]),
    },
  });

  // Log activity
  try {
    await db.activityLog.create({
      data: {
        workspaceId: (await db.workspace.findFirst())?.id ?? "",
        type: "ticket.created",
        message: `Ticket #${ticket.ticketNo} created: ${subject}`,
        meta: JSON.stringify({ ticketId: ticket.id, flowId, chatId: ctx.chatId }),
      },
    });
  } catch {}

  return ticket;
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
