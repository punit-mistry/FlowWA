import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  const sessions = await db.session.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json(sessions.map((s) => ({
    id: s.id,
    label: s.label,
    status: s.status,
    phoneNumber: s.phoneNumber,
    pushName: s.pushName,
    avatarUrl: s.avatarUrl,
    about: s.about,
    platform: s.platform,
    battery: s.battery,
    connectedAt: s.connectedAt?.toISOString(),
    lastSeen: s.lastSeen?.toISOString(),
  })));
}

// Create a new session and generate a (simulated) QR code
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const label = body.label ?? "WhatsApp Session";
  // Resolve a workspace + owner user to attach the session to
  const ws = await db.workspace.findFirst({ include: { members: true } });
  const ownerId = ws?.members?.find((m) => m.role === "owner")?.userId ?? ws?.members?.[0]?.userId ?? "";
  // Simulate a QR payload that whatsapp-web.js would produce
  const qrData = `2@${Buffer.from(Math.random().toString(36).slice(2)).toString("base64")},${Date.now()},${Math.random().toString(36).slice(2, 10)}==,${label}`;

  const session = await db.session.create({
    data: { label, status: "qr", qrData, workspaceId: ws?.id ?? "", userId: ownerId },
  });

  // Auto-progress the connection state to simulate scanning
  setTimeout(async () => {
    try {
      await db.session.update({
        where: { id: session.id },
        data: {
          status: "connecting",
        },
      });
    } catch { /* ignore */ }
  }, 6000);

  setTimeout(async () => {
    try {
      await db.session.update({
        where: { id: session.id },
        data: {
          status: "connected",
          phoneNumber: "+91 9" + Math.floor(8000000000 + Math.random() * 1999999999),
          pushName: label,
          about: "Hey there! I am using WhatsApp.",
          platform: "Android",
          battery: Math.floor(70 + Math.random() * 30),
          connectedAt: new Date(),
          lastSeen: new Date(),
          qrData: null,
        },
      });
    } catch { /* ignore */ }
  }, 12000);

  return NextResponse.json({ id: session.id, label, status: "qr", qrData });
}
