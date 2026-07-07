import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeCampaign } from "@/lib/serialize";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const c = await db.campaign.findUnique({ where: { id } });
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
    const { id } = await params;
    const body = await req.json();
    const c = await db.campaign.update({
      where: { id },
      data: { status: body.status ?? undefined },
    });
    return NextResponse.json(serializeCampaign(c));
  } catch {
    return NextResponse.json({ error: "Failed to update campaign" }, { status: 500 });
  }
}
