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

export interface FlowState {
  flowId: string;
  nextNodeId: string;
  vars: Record<string, string>;
  inputVariable?: string;
}

export async function executeFlow(flow: any, ctx: FlowContext, resumeState?: FlowState) {
  const nodes: FlowNode[] = JSON.parse(flow.nodes || "[]");
  const edges: FlowEdge[] = JSON.parse(flow.edges || "[]");

  if (nodes.length === 0) {
    await clearFlowState(ctx.chatId);
    return;
  }

  console.log(`[flow-engine] ${resumeState ? "resuming" : "executing"} flow "${flow.name}" for session ${ctx.sessionId}`);

  const nodeMap = new Map<string, FlowNode>();
  nodes.forEach((n) => nodeMap.set(n.id, n));

  const edgesFrom = new Map<string, FlowEdge[]>();
  edges.forEach((e) => {
    const arr = edgesFrom.get(e.source) ?? [];
    arr.push(e);
    edgesFrom.set(e.source, arr);
  });

  const startNode = nodes.find((n) => n.data.type === "start") ?? nodes[0];
  if (!startNode) {
    await clearFlowState(ctx.chatId);
    return;
  }

  const vars: Record<string, string> = {
    contact_name: ctx.contact.name,
    contact_phone: ctx.contact.phone,
    message: ctx.message || "",
  };

  if (resumeState) {
    Object.assign(vars, resumeState.vars);
    if (resumeState.inputVariable) {
      vars[resumeState.inputVariable] = ctx.message;
    }
  }

  if (!resumeState) {
    try {
      await db.flow.update({ where: { id: flow.id }, data: { runs: { increment: 1 } } });
    } catch {}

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
  }

  const visited = new Set<string>();
  let paused = false;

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

      case "switch": {
        const varValue = vars[config.variable ?? ""] ?? "";
        const cases: string[] = config.cases ?? [];
        const outEdges = edgesFrom.get(nodeId) ?? [];
        let matched = false;
        for (const c of cases) {
          if (varValue.includes(c)) {
            const edge = outEdges.find((e) => e.sourceHandle === c || e.label === c);
            if (edge) {
              await executeFrom(edge.target);
              matched = true;
            }
            break;
          }
        }
        if (!matched) {
          const defaultEdge = outEdges.find((e) => !e.sourceHandle && !e.label);
          if (defaultEdge) await executeFrom(defaultEdge.target);
        }
        return;
      }

      case "loop": {
        const name = config.variable ?? "index";
        const count = Number(config.count ?? 3);
        const current = Number(vars[name] || 0);
        const outEdges = edgesFrom.get(nodeId) ?? [];
        if (current < count) {
          vars[name] = String(current + 1);
          const bodyEdge = outEdges.find((e) => e.sourceHandle === "body" || (!e.sourceHandle && e.label !== "exit"));
          if (bodyEdge) await executeFrom(bodyEdge.target);
        } else {
          delete vars[name];
          const exitEdge = outEdges.find((e) => e.sourceHandle === "exit" || e.label === "exit");
          if (exitEdge) await executeFrom(exitEdge.target);
        }
        return;
      }

      case "delay": {
        const value = Number(config.value ?? config.duration ?? 1);
        const unit = config.unit ?? "seconds";
        const ms = unit === "minutes" ? value * 60000 : unit === "hours" ? value * 3600000 : value * 1000;
        await sleep(Math.min(ms, 300000));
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
        try {
          await db.chat.update({ where: { id: ctx.chatId }, data: { status: "pending" } });
        } catch {}
        const next = edgesFrom.get(nodeId)?.[0]?.target;
        if (next) await executeFrom(next);
        return;
      }

      case "notifyAdmin": {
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

      case "webhook":
      case "http": {
        const method = String(config.method ?? "POST").toUpperCase();
        const url = interpolate(String(config.url ?? ""), vars);
        const headers = config.headers ? JSON.parse(interpolate(JSON.stringify(config.headers), vars)) : {};
        const bodyStr = interpolate(String(config.body ?? ""), vars);
        if (url) {
          try {
            const fetchOpts: any = { method, headers, signal: AbortSignal.timeout(30000) };
            if (method !== "GET" && bodyStr) fetchOpts.body = bodyStr;
            const res = await fetch(url, fetchOpts);
            const text = await res.text();
            vars.http_status = String(res.status);
            vars.http_body = text.slice(0, 5000);
          } catch (e: any) {
            console.log(`[flow-engine] http/webhook error: ${e?.message}`);
            vars.http_status = "error";
            vars.http_body = e?.message || "Unknown error";
          }
        }
        const next = edgesFrom.get(nodeId)?.[0]?.target;
        if (next) await executeFrom(next);
        return;
      }

      case "email": {
        const to = interpolate(String(config.to ?? ""), vars);
        const subject = interpolate(String(config.subject ?? ""), vars);
        const body2 = interpolate(String(config.body ?? ""), vars);
        if (to) {
          try {
            const SMTP_HOST = process.env.SMTP_HOST || "";
            const SMTP_PORT = parseInt(process.env.SMTP_PORT || "587");
            const SMTP_USER = process.env.SMTP_USER || "";
            const SMTP_PASS = process.env.SMTP_PASS || "";
            if (SMTP_HOST && SMTP_USER) {
              try {
                const nodemailer = require("nodemailer");
                const transporter = nodemailer.createTransport({
                  host: SMTP_HOST, port: SMTP_PORT, secure: SMTP_PORT === 465,
                  auth: { user: SMTP_USER, pass: SMTP_PASS },
                });
                await transporter.sendMail({ from: SMTP_USER, to, subject, text: body2 });
                console.log(`[flow-engine] email sent to ${to}`);
              } catch (e: any) {
                console.log(`[flow-engine] email send failed (nodemailer missing?): ${e?.message}`);
                await db.activityLog.create({
                  data: {
                    workspaceId: (await db.workspace.findFirst())?.id ?? "",
                    type: "chat.assigned",
                    message: `[EMAIL] To: ${to}, Subject: ${subject}, Body: ${body2}`,
                    meta: JSON.stringify({ type: "email", to, subject }),
                  },
                });
              }
            } else {
              await db.activityLog.create({
                data: {
                  workspaceId: (await db.workspace.findFirst())?.id ?? "",
                  type: "chat.assigned",
                  message: `[EMAIL] To: ${to}, Subject: ${subject}, Body: ${body2}`,
                  meta: JSON.stringify({ type: "email", to, subject }),
                },
              });
              console.log(`[flow-engine] email logged (no SMTP configured): to=${to}`);
            }
          } catch (e: any) {
            console.log(`[flow-engine] email error: ${e?.message}`);
          }
        }
        const next = edgesFrom.get(nodeId)?.[0]?.target;
        if (next) await executeFrom(next);
        return;
      }

      case "sms": {
        const to = interpolate(String(config.to ?? ""), vars);
        const body2 = interpolate(String(config.body ?? ""), vars);
        if (to && body2) {
          try {
            const SMS_API_URL = process.env.SMS_API_URL || "";
            if (SMS_API_URL) {
              const res = await fetch(SMS_API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ to, message: body2 }),
                signal: AbortSignal.timeout(15000),
              });
              if (!res.ok) console.log(`[flow-engine] sms api error: ${res.status}`);
            } else {
              await db.activityLog.create({
                data: {
                  workspaceId: (await db.workspace.findFirst())?.id ?? "",
                  type: "chat.assigned",
                  message: `[SMS] To: ${to}, Body: ${body2}`,
                  meta: JSON.stringify({ type: "sms", to }),
                },
              });
              console.log(`[flow-engine] sms logged (no SMS_API_URL configured): to=${to}`);
            }
          } catch (e: any) {
            console.log(`[flow-engine] sms error: ${e?.message}`);
          }
        }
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
        if (next) {
          const state: FlowState = {
            flowId: flow.id,
            nextNodeId: next,
            vars: { ...vars },
            inputVariable: config.variable,
          };
          paused = true;
          try {
            await db.chat.update({
              where: { id: ctx.chatId },
              data: { flowState: JSON.stringify(state) },
            });
          } catch {}
        }
        return;
      }

      case "choice": {
        let text = interpolate(String(config.text ?? ""), vars);
        const options: string[] = config.options ?? [];
        if (options.length > 0) {
          text += "\n\n" + options.map((o: string, i: number) => `${i + 1}. ${o}`).join("\n");
        }
        const target = ctx.fromJid || ctx.phoneNum || ctx.contact.phone;
        await sendWhatsApp(ctx.sessionId, target, text);
        const next = edgesFrom.get(nodeId)?.[0]?.target;
        if (next) {
          const state: FlowState = {
            flowId: flow.id,
            nextNodeId: next,
            vars: { ...vars },
            inputVariable: config.variable,
          };
          paused = true;
          try {
            await db.chat.update({
              where: { id: ctx.chatId },
              data: { flowState: JSON.stringify(state) },
            });
          } catch {}
        }
        return;
      }

      case "media": {
        const target = ctx.fromJid || ctx.phoneNum || ctx.contact.phone;
        const mediaUrl = interpolate(String(config.url ?? ""), vars);
        const mediaType = String(config.mediaType ?? "image");
        const caption = interpolate(String(config.caption ?? ""), vars);
        if (mediaUrl) {
          try {
            const res = await fetch(`${WA_SERVICE}/send`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ sessionId: ctx.sessionId, to: target, mediaUrl, mediaType, caption }),
              signal: AbortSignal.timeout(120000),
            });
            if (!res.ok) {
              const data = await res.json().catch(() => ({}));
              console.log(`[flow-engine] sendMedia failed: HTTP ${res.status} ${data.error || ""}`);
            }
          } catch (e: any) {
            console.log(`[flow-engine] sendMedia error: ${e?.message}`);
          }
        }
        const next = edgesFrom.get(nodeId)?.[0]?.target;
        if (next) await executeFrom(next);
        return;
      }

      case "contact": {
        const target = ctx.fromJid || ctx.phoneNum || ctx.contact.phone;
        const contactName = interpolate(String(config.name ?? ""), vars);
        const contactPhone = interpolate(String(config.phone ?? ""), vars);
        if (contactName && contactPhone) {
          try {
            const res = await fetch(`${WA_SERVICE}/send`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ sessionId: ctx.sessionId, to: target, contactName, contactPhone }),
              signal: AbortSignal.timeout(60000),
            });
            if (!res.ok) {
              const data = await res.json().catch(() => ({}));
              console.log(`[flow-engine] sendContact failed: HTTP ${res.status} ${data.error || ""}`);
            }
          } catch (e: any) {
            console.log(`[flow-engine] sendContact error: ${e?.message}`);
          }
        }
        const next = edgesFrom.get(nodeId)?.[0]?.target;
        if (next) await executeFrom(next);
        return;
      }

      case "location": {
        const target = ctx.fromJid || ctx.phoneNum || ctx.contact.phone;
        const lat = parseFloat(String(config.lat ?? ""));
        const lng = parseFloat(String(config.lng ?? ""));
        if (!isNaN(lat) && !isNaN(lng)) {
          try {
            const res = await fetch(`${WA_SERVICE}/send`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                sessionId: ctx.sessionId,
                to: target,
                lat,
                lng,
                name: interpolate(String(config.name ?? ""), vars),
              }),
              signal: AbortSignal.timeout(100000),
            });
            if (!res.ok) {
              const data = await res.json().catch(() => ({}));
              console.log(`[flow-engine] sendLocation failed: HTTP ${res.status} ${data.error || ""}`);
            }
          } catch (e: any) {
            console.log(`[flow-engine] sendLocation error: ${e?.message}`);
          }
        }
        const next = edgesFrom.get(nodeId)?.[0]?.target;
        if (next) await executeFrom(next);
        return;
      }

      case "typing": {
        const next = edgesFrom.get(nodeId)?.[0]?.target;
        if (next) await executeFrom(next);
        return;
      }

      case "end":
        await clearFlowState(ctx.chatId);
        return;

      default:
        const next = edgesFrom.get(nodeId)?.[0]?.target;
        if (next) await executeFrom(next);
        return;
    }
  }

  const startFrom = resumeState?.nextNodeId || startNode.id;
  await executeFrom(startFrom);

  if (!paused) {
    await clearFlowState(ctx.chatId);
  }
}

async function clearFlowState(chatId: string) {
  try {
    await db.chat.update({
      where: { id: chatId },
      data: { flowState: "" },
    });
  } catch {}
}

function interpolate(text: string, vars: Record<string, string>): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`);
}

async function sendWhatsApp(sessionId: string, to: string, message: string) {
  if (!to) { console.log(`[flow-engine] cannot send: empty target`); return; }
  if (!message) return;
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
