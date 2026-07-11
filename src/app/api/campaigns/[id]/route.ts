import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeCampaign } from "@/lib/serialize";
import { getAuthWorkspaceId } from "@/lib/auth";

async function getWsId(req: NextRequest) {
  const wsId = await getAuthWorkspaceId(req);
  if (!wsId) throw new Error("Unauthorized");
  return wsId;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const wsId = await getWsId(req);
    const { id } = await params;
    const c = await db.campaign.findFirst({ where: { id, workspaceId: wsId } });
    if (!c) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const dbLogs = await db.campaignLog.findMany({
      where: { campaignId: c.id },
      orderBy: { sentAt: "desc" },
      take: 50,
    });

    return NextResponse.json({ ...serializeCampaign(c), logs: dbLogs });
  } catch {
    return NextResponse.json({ error: "Failed to fetch campaign" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const wsId = await getWsId(req);
    const { id } = await params;
    const body = await req.json();
    const c = await db.campaign.update({
      where: { id, workspaceId: wsId },
      data: { status: body.status ?? undefined },
    });
    return NextResponse.json(serializeCampaign(c));
  } catch {
    return NextResponse.json({ error: "Failed to update campaign" }, { status: 500 });
  }
}
