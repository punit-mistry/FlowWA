import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// Called by the wa-service to persist live connection state to the DB
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { sessionId, status, phoneNumber, pushName, platform, battery, about, connectedAt } = body;

  try {
    const existing = await db.session.findUnique({ where: { id: sessionId } });
    if (!existing) {
      return NextResponse.json({ ok: false, reason: "session not in db" }, { status: 404 });
    }

    // Only upgrade status, don't downgrade connected → connecting from stale events
    const patch: any = { status };
    if (status === "connected") {
      patch.phoneNumber = phoneNumber ?? existing.phoneNumber;
      patch.pushName = pushName ?? existing.pushName;
      patch.platform = platform ?? existing.platform;
      patch.battery = battery ?? existing.battery;
      patch.about = about ?? existing.about;
      patch.connectedAt = connectedAt ? new Date(connectedAt) : new Date();
      patch.lastSeen = new Date();
      patch.qrData = null;
    } else if (status === "qr") {
      patch.qrData = body.qr ?? existing.qrData;
    } else if (status === "disconnected" || status === "auth_failure" || status === "logged_out") {
      patch.qrData = null;
      if (status !== "logged_out") {
        // keep phoneNumber etc. for display history on disconnected
      } else {
        patch.phoneNumber = null;
        patch.pushName = null;
        patch.connectedAt = null;
      }
    }

    await db.session.update({ where: { id: sessionId }, data: patch });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message }, { status: 500 });
  }
}
