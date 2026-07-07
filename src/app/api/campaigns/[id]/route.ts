import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeCampaign } from "@/lib/serialize";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await db.campaign.findUnique({ where: { id } });
  if (!c) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Generate sample logs based on recipient count
  const logs = Array.from({ length: Math.min(c.total, 50) }, (_, i) => ({
    id: `${c.id}-log-${i}`,
    campaignId: c.id,
    phone: `+91 9${String(8000000000 + i * 137911).slice(0, 9)}`,
    name: ["Vikram", "Sneha", "Arjun", "Divya", "Karan", "Ananya", "Meera", "Aditya"][i % 8],
    status: i < c.sent ? (i % 50 === 0 ? "failed" : i % 3 === 0 ? "read" : "delivered") : "pending",
    attempts: 1,
    sentAt: i < c.sent ? new Date(Date.now() - i * 1000 * 60).toISOString() : undefined,
    error: i % 50 === 0 && i < c.sent ? "Recipient not on WhatsApp" : undefined,
  }));

  return NextResponse.json({ ...serializeCampaign(c), logs });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const c = await db.campaign.update({
    where: { id },
    data: { status: body.status ?? undefined },
  });
  return NextResponse.json(serializeCampaign(c));
}
