import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeCampaign } from "@/lib/serialize";

export async function GET() {
  const campaigns = await db.campaign.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(campaigns.map(serializeCampaign));
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const ws = await db.workspace.findFirst();
  const session = await db.session.findFirst({ where: { status: "connected" } });
  if (!session) return NextResponse.json({ error: "No connected WhatsApp session" }, { status: 400 });

  const recipients = body.recipients ?? [];
  const campaign = await db.campaign.create({
    data: {
      workspaceId: ws?.id ?? "",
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

  // Simulate sending progress for instant campaigns
  if (!body.schedule && recipients.length > 0) {
    simulateCampaignProgress(campaign.id, recipients.length);
  }

  return NextResponse.json(serializeCampaign(campaign));
}

// Simulate sending: increment counters over time
function simulateCampaignProgress(campaignId: string, total: number) {
  let sent = 0;
  const interval = setInterval(async () => {
    const batch = Math.min(Math.ceil(total / 20) + 1, total - sent);
    sent += batch;
    const failed = Math.floor(batch * 0.02);
    const delivered = batch - failed;
    const read = Math.floor(delivered * 0.7);
    try {
      const c = await db.campaign.findUnique({ where: { id: campaignId } });
      if (!c) { clearInterval(interval); return; }
      await db.campaign.update({
        where: { id: campaignId },
        data: {
          sent: c.sent + batch,
          delivered: c.delivered + delivered,
          read: c.read + read,
          failed: c.failed + failed,
          status: sent >= total ? "completed" : "running",
        },
      });
    } catch { /* */ }
    if (sent >= total) clearInterval(interval);
  }, 2500);
}
