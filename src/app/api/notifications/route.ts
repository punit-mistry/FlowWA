import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const notifs = await db.notification.findMany({ orderBy: { createdAt: "desc" }, take: 20 });
    return NextResponse.json(notifs.map((n) => ({
      id: n.id, title: n.title, body: n.body, type: n.type, read: n.read, createdAt: n.createdAt.toISOString(),
    })));
  } catch {
    return NextResponse.json({ error: "Failed to fetch notifications" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    if (body.markAllRead) {
      await db.notification.updateMany({ where: { read: false }, data: { read: true } });
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to update notifications" }, { status: 500 });
  }
}
