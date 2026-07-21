import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

const WA_SERVICE = "http://127.0.0.1:3002";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const chat = await db.chat.findUnique({
      where: { id },
      include: { contact: true, assigned: true, messages: { orderBy: { createdAt: "asc" } } },
    });
    if (!chat) return NextResponse.json({ error: "Not found" }, { status: 404 });

    return NextResponse.json({
      id: chat.id,
      contactId: chat.contactId,
      contactName: chat.contact?.name ?? "Unknown",
      contactPhone: chat.contact?.phone ?? "",
      contactEmail: chat.contact?.email,
      contactCompany: chat.contact?.company,
      status: chat.status,
      pinned: chat.pinned,
      unread: chat.unread,
      assignedAgent: chat.assigned?.name ?? null,
      avatarColor: `hsl(${(chat.id.charCodeAt(0) * 7) % 360} 65% 50%)`,
      messages: chat.messages.map((m) => ({
        id: m.id,
        direction: m.direction,
        type: m.type,
        body: m.body,
        mediaUrl: m.mediaUrl,
        fileName: m.fileName,
        status: m.status,
        fromMe: m.fromMe,
        createdAt: m.createdAt.toISOString(),
      })),
    });
  } catch {
    return NextResponse.json({ error: "Failed to fetch messages" }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();

    const chat = await db.chat.findUnique({
      where: { id },
      include: { contact: true, session: true },
    });
    if (!chat) return NextResponse.json({ error: "Chat not found" }, { status: 404 });

    const phone = chat.contact.phone.replace(/[^\d]/g, "");
    const sessionId = chat.sessionId;

    if (!chat.session || chat.session.status !== "connected") {
      return NextResponse.json({ error: "WhatsApp session not connected. Connect WhatsApp first." }, { status: 400 });
    }

    let waResult: { ok?: boolean; messageId?: string; error?: string } = {};
    try {
      const waRes = await fetch(`${WA_SERVICE}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, to: phone, message: body.body ?? "" }),
        signal: AbortSignal.timeout(30000),
      });
      waResult = await waRes.json();
    } catch (e: any) {
      waResult = { error: e?.message || "wa-service unreachable" };
    }

    const sentOk = waResult?.ok === true;
    const msg = await db.message.create({
      data: {
        chatId: id,
        direction: "outbound",
        type: body.type ?? "text",
        body: body.body ?? "",
        mediaUrl: body.mediaUrl,
        fileName: body.fileName,
        status: sentOk ? "sent" : "failed",
        fromMe: true,
      },
    });

    await db.chat.update({
      where: { id },
      data: { lastMessage: body.body ?? "", lastMessageAt: new Date(), unread: 0 },
    });

    if (!sentOk) {
      return NextResponse.json({
        id: msg.id, direction: "outbound", type: msg.type, body: msg.body,
        status: "failed", fromMe: true, createdAt: msg.createdAt.toISOString(),
        waError: waResult.error || "send failed",
      }, { status: 502 });
    }

    return NextResponse.json({
      id: msg.id, direction: "outbound", type: msg.type, body: msg.body,
      status: msg.status, fromMe: true, createdAt: msg.createdAt.toISOString(),
    });
  } catch {
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}
