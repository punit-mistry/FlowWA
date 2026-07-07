import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

const WA_SERVICE = "http://127.0.0.1:3001";

export async function GET() {
  // Sync DB session records with the wa-service live state
  const dbSessions = await db.session.findMany({ orderBy: { createdAt: "desc" } });
  let live: any[] = [];
  try {
    const r = await fetch(`${WA_SERVICE}/sessions`, { cache: "no-store" });
    if (r.ok) live = await r.json();
  } catch {
    /* service down — fall back to DB */
  }
  const liveMap = new Map(live.map((s: any) => [s.id, s]));

  const out = dbSessions.map((s) => {
    const lv = liveMap.get(s.id);
    return {
      id: s.id,
      label: s.label,
      // Prefer live status when the wa-service is actually running this session
      status: lv?.status ?? s.status,
      phoneNumber: lv?.info?.phoneNumber ?? s.phoneNumber,
      pushName: lv?.info?.pushName ?? s.pushName,
      avatarUrl: s.avatarUrl,
      about: s.about,
      platform: lv?.info?.platform ?? s.platform,
      battery: s.battery,
      connectedAt: lv?.connectedAt ? new Date(lv.connectedAt).toISOString() : s.connectedAt?.toISOString(),
      lastSeen: s.lastSeen?.toISOString(),
      qrData: lv?.qr ?? null,
      liveService: !!lv,
    };
  });
  return NextResponse.json(out);
}

// Create a new session and start a REAL whatsapp-web.js client in the wa-service
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const label = body.label ?? "WhatsApp Session";

  const ws = await db.workspace.findFirst({ include: { members: true } });
  const ownerId = ws?.members?.find((m) => m.role === "owner")?.userId ?? ws?.members?.[0]?.userId ?? "";

  // Create the DB record first (disconnected until wa-service confirms QR)
  const session = await db.session.create({
    data: { label, status: "connecting", workspaceId: ws?.id ?? "", userId: ownerId },
  });

  // Ask the wa-service to start a real client — this spawns Puppeteer + WhatsApp Web
  let qrData: string | null = null;
  let serviceError: string | null = null;
  try {
    const r = await fetch(`${WA_SERVICE}/session/${session.id}`, {
      method: "POST",
      cache: "no-store",
    });
    if (!r.ok) {
      serviceError = `wa-service HTTP ${r.status}`;
    } else {
      const data = await r.json();
      qrData = data.qr ?? null;
    }
  } catch (e: any) {
    serviceError = e?.message ?? "wa-service unreachable";
  }

  if (serviceError) {
    // Persist a flag so the UI can show a helpful message
    await db.session.update({
      where: { id: session.id },
      data: { status: "auth_failure" },
    });
    return NextResponse.json(
      {
        id: session.id,
        label,
        status: "auth_failure",
        qrData: null,
        serviceError,
      },
      { status: 503 }
    );
  }

  await db.session.update({
    where: { id: session.id },
    data: { status: "qr", qrData },
  });

  return NextResponse.json({ id: session.id, label, status: "qr", qrData });
}
