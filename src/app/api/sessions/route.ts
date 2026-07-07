import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

const WA_SERVICE = "http://127.0.0.1:3002";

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
  const liveSessionIds = new Set(live.map((s: any) => s.id));

  // Auto-restart sessions that are connected in DB but not live in wa-service
  // (happens when wa-service restarts — LocalAuth reconnects without QR)
  for (const s of dbSessions) {
    if ((s.status === "connected" || s.status === "qr" || s.status === "connecting") && !liveSessionIds.has(s.id)) {
      fetch(`${WA_SERVICE}/session/${s.id}`, { method: "POST", cache: "no-store" }).catch(() => {});
    }
  }

  const out = dbSessions.map((s) => {
    const lv = live.find((x: any) => x.id === s.id);
    return {
      id: s.id,
      label: s.label,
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

  // Ensure a workspace + owner user exist (auto-provision if DB is fresh)
  let ws = await db.workspace.findFirst({ include: { members: true } });
  if (!ws) {
    const user = await db.user.create({
      data: { email: "admin@flowwa.local", name: "Admin", passwordHash: "", role: "owner" },
    });
    const newWs = await db.workspace.create({
      data: { name: "My Workspace", slug: "my-workspace" },
    });
    await db.workspaceMember.create({
      data: { workspaceId: newWs.id, userId: user.id, role: "owner" },
    });
    ws = (await db.workspace.findFirst({ where: { id: newWs.id }, include: { members: true } }))!;
  }
  const ownerId = ws.members?.find((m) => m.role === "owner")?.userId ?? ws.members?.[0]?.userId ?? "";

  // Create the DB record first (disconnected until wa-service confirms QR)
  const session = await db.session.create({
    data: { label, status: "connecting", workspaceId: ws.id, userId: ownerId },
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
