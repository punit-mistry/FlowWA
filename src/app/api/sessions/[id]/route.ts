import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await db.session.findUnique({ where: { id } });
  if (!session) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({
    id: session.id,
    label: session.label,
    status: session.status,
    phoneNumber: session.phoneNumber,
    pushName: session.pushName,
    avatarUrl: session.avatarUrl,
    about: session.about,
    platform: session.platform,
    battery: session.battery,
    connectedAt: session.connectedAt?.toISOString(),
    lastSeen: session.lastSeen?.toISOString(),
    qrData: session.qrData,
  });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await db.session.update({ where: { id }, data: { status: "disconnected", qrData: null, connectedAt: null, phoneNumber: null, pushName: null } });
  return NextResponse.json({ ok: true });
}

// Regenerate QR
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  if (body.action === "regenerate") {
    const qrData = `2@${Buffer.from(Math.random().toString(36).slice(2)).toString("base64")},${Date.now()},${Math.random().toString(36).slice(2, 10)}==,regen`;
    await db.session.update({ where: { id }, data: { status: "qr", qrData } });
    return NextResponse.json({ qrData });
  }
  if (body.action === "disconnect") {
    await db.session.update({ where: { id }, data: { status: "disconnected", qrData: null, connectedAt: null, phoneNumber: null, pushName: null } });
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
