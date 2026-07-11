import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthWorkspaceId } from "@/lib/auth";

const WA_SERVICE = "http://127.0.0.1:3002";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const wsId = await getAuthWorkspaceId(req);
  if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const { id } = await params;

  // Pull live state from wa-service
  let live: any = null;
  try {
    const r = await fetch(`${WA_SERVICE}/session/${id}`, { cache: "no-store" });
    if (r.ok) live = await r.json();
  } catch {
    /* service down */
  }

  const dbSession = await db.session.findFirst({ where: { id, workspaceId: wsId } });
  if (!dbSession && !live) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // If live status says connected, persist to DB
  if (live?.status === "connected" && dbSession && dbSession.status !== "connected") {
    await db.session.update({
      where: { id },
      data: {
        status: "connected",
        phoneNumber: live.info?.phoneNumber ?? null,
        pushName: live.info?.pushName ?? null,
        platform: live.info?.platform ?? null,
        connectedAt: live.connectedAt ? new Date(live.connectedAt) : new Date(),
        lastSeen: new Date(),
        qrData: null,
      },
    });
  } else if (live && dbSession) {
    // Keep QR in sync for the UI
    await db.session.update({
      where: { id },
      data: { status: live.status, qrData: live.qr ?? null },
    });
  }

  return NextResponse.json({
    id,
    label: dbSession?.label,
    status: live?.status ?? dbSession?.status ?? "disconnected",
    phoneNumber: live?.info?.phoneNumber ?? dbSession?.phoneNumber,
    pushName: live?.info?.pushName ?? dbSession?.pushName,
    avatarUrl: dbSession?.avatarUrl,
    about: dbSession?.about,
    platform: live?.info?.platform ?? dbSession?.platform,
    battery: dbSession?.battery,
    connectedAt: live?.connectedAt
      ? new Date(live.connectedAt).toISOString()
      : dbSession?.connectedAt?.toISOString(),
    lastSeen: dbSession?.lastSeen?.toISOString(),
    qrData: live?.qr ?? null,
    liveService: !!live,
  });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const wsId = await getAuthWorkspaceId(req);
  if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const { id } = await params;
  // Stop the real client
  try {
    await fetch(`${WA_SERVICE}/session/${id}`, { method: "DELETE", cache: "no-store" });
  } catch {}
  await db.session.update({
    where: { id, workspaceId: wsId },
    data: { status: "disconnected", qrData: null, connectedAt: null, phoneNumber: null, pushName: null },
  });
  return NextResponse.json({ ok: true });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const wsId = await getAuthWorkspaceId(req);
  if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));

  if (body.action === "regenerate") {
    // Restart the real client → produces a fresh QR
    try {
      await fetch(`${WA_SERVICE}/session/${id}`, { method: "DELETE", cache: "no-store" });
    } catch {}
    const r = await fetch(`${WA_SERVICE}/session/${id}`, { method: "POST", cache: "no-store" });
    const data = await r.json().catch(() => ({}));
    await db.session.update({ where: { id }, data: { status: "qr", qrData: data.qr ?? null } });
    return NextResponse.json({ qrData: data.qr ?? null });
  }
  if (body.action === "disconnect") {
    try {
      await fetch(`${WA_SERVICE}/session/${id}`, { method: "DELETE", cache: "no-store" });
    } catch {}
    await db.session.update({
      where: { id },
      data: { status: "disconnected", qrData: null, connectedAt: null, phoneNumber: null, pushName: null },
    });
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
