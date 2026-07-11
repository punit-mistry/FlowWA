import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeCampaign } from "@/lib/serialize";
import { getAuthWorkspaceId, getAuthUserId } from "@/lib/auth";

const WA_SERVICE = "http://127.0.0.1:3002";

export async function GET(req: NextRequest) {
  const wsId = await getAuthWorkspaceId(req);
  if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const campaigns = await db.campaign.findMany({
    where: { workspaceId: wsId },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(campaigns.map(serializeCampaign));
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const wsId = await getAuthWorkspaceId(req);
  const userId = await getAuthUserId(req);
  if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  // Use the sessionId from the request, or fall back to the first connected session
  let session;
  if (body.sessionId) {
    session = await db.session.findUnique({ where: { id: body.sessionId } });
    if (!session) return NextResponse.json({ error: "Specified session not found" }, { status: 400 });
  } else {
    session = await db.session.findFirst({ where: { status: "connected" } });
    if (!session) return NextResponse.json({ error: "No connected WhatsApp session. Connect WhatsApp first." }, { status: 400 });
  }

  const recipients = body.recipients ?? [];
  const campaign = await db.campaign.create({
    data: {
      workspaceId: wsId,
      sessionId: session.id,
      name: body.name ?? "Untitled Campaign",
      message: body.message ?? "",
      mediaUrl: body.mediaUrl ?? null,
      mediaType: body.mediaType ?? null,
      recipients: JSON.stringify(recipients),
      variables: JSON.stringify(body.variables ?? {}),
      schedule: body.schedule ?? null,
      recurring: body.recurring ?? null,
      status: body.schedule ? "queued" : "running",
      delayMin: body.delayMin ?? 2000,
      delayMax: body.delayMax ?? 5000,
      total: recipients.length,
      sent: 0, delivered: 0, read: 0, failed: 0,
    },
  });

  // Actually send messages via the wa-service (real WhatsApp delivery).
  // Runs in the background; the UI polls /api/campaigns/[id] for progress.
  if (!body.schedule && recipients.length > 0) {
    sendCampaignForReal(campaign.id, session.id, body.message, recipients, body.delayMin ?? 2000, body.delayMax ?? 5000).catch((e) => {
      console.log("[campaign] background send error:", e?.message);
    });
  }

  return NextResponse.json(serializeCampaign(campaign));
}

// Interpolate {{variables}} in the message template using recipient fields
function interpolate(msg: string, r: any): string {
  const now = new Date();
  const vars: Record<string, string> = {
    name: r.name ?? "",
    phone: r.phone ?? "",
    email: r.email ?? "",
    company: r.company ?? "",
    date: now.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
    time: now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
    ...(r.customFields ?? {}),
  };
  return msg.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`);
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

// Send each recipient a real WhatsApp message via the wa-service, with a
// random delay between delayMin and delayMax. Updates campaign counters +
// creates campaign logs in real time.
async function sendCampaignForReal(
  campaignId: string,
  sessionId: string,
  messageTemplate: string,
  recipients: any[],
  delayMin: number,
  delayMax: number,
) {
  console.log(`[campaign:${campaignId}] starting real send to ${recipients.length} recipients via session ${sessionId}`);
  // Resolve the contact for each recipient (best-effort) to link logs
  for (const r of recipients) {
    // Check if campaign was cancelled
    const current = await db.campaign.findUnique({ where: { id: campaignId } });
    if (!current || current.status === "cancelled") {
      console.log(`[campaign:${campaignId}] stopped (deleted or cancelled)`);
      return;
    }

    const phone = String(r.phone || "").replace(/[^\d]/g, "");
    const interpolated = interpolate(messageTemplate, { ...r, phone });

    // Try to find an existing contact to link the log (match by full phone)
    let contactId: string | undefined;
    try {
      const contact = await db.contact.findFirst({ where: { phone: { contains: phone } } });
      contactId = contact?.id;
    } catch {}

    let status: "sent" | "failed" = "failed";
    let errorMsg: string | undefined;

    try {
      const res = await fetch(`${WA_SERVICE}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, to: phone, message: interpolated }),
        signal: AbortSignal.timeout(50000),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        status = "sent";
      } else {
        errorMsg = data.error || `HTTP ${res.status}`;
      }
    } catch (e: any) {
      errorMsg = e?.name === "TimeoutError" ? "Send timed out (wa-service slow)" : (e?.message ?? "network error");
    }

    // Write the campaign log
    try {
      await db.campaignLog.create({
        data: {
          campaignId,
          contactId: contactId ?? null,
          phone,
          name: r.name ?? null,
          status,
          error: errorMsg,
          attempts: 1,
          sentAt: status === "sent" ? new Date() : null,
        },
      });
    } catch {}

    // Update counters (use increment to avoid race conditions)
    try {
      const patch: any = {
        sent: { increment: 1 },
      };
      if (status === "sent") {
        patch.delivered = { increment: 1 };
      } else {
        patch.failed = { increment: 1 };
      }
      const updated = await db.campaign.update({
        where: { id: campaignId, total: { gt: 0 } },
        data: patch,
      });
      if (updated.sent >= updated.total) {
        await db.campaign.update({ where: { id: campaignId, status: { not: "cancelled" } }, data: { status: "completed" } });
      }
    } catch (e: any) {
      console.log(`[campaign:${campaignId}] counter update error: ${e?.message}`);
    }

    console.log(`[campaign:${campaignId}] ${status} -> ${phone} (${r.name})${errorMsg ? " :: " + errorMsg : ""}`);

    // Delay before next recipient (skip after the last one)
    if (recipients.indexOf(r) < recipients.length - 1) {
      const delay = delayMin + Math.floor(Math.random() * Math.max(0, delayMax - delayMin));
      await sleep(delay);
    }
  }

  // Ensure final status is completed
  try {
    await db.campaign.update({ where: { id: campaignId }, data: { status: "completed" } });
    console.log(`[campaign:${campaignId}] ✅ completed`);
  } catch {}
}
