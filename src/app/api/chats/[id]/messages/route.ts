import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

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
    const msg = await db.message.create({
      data: {
        chatId: id,
        direction: "outbound",
        type: body.type ?? "text",
        body: body.body ?? "",
        mediaUrl: body.mediaUrl,
        fileName: body.fileName,
        status: "sent",
        fromMe: true,
      },
    });
    await db.chat.update({
      where: { id },
      data: { lastMessage: body.body ?? "", lastMessageAt: new Date(), unread: 0 },
    });
    setTimeout(async () => {
      try {
        await db.message.update({ where: { id: msg.id }, data: { status: "delivered" } });
      } catch { /* */ }
    }, 1500);
    setTimeout(async () => {
      try {
        await db.message.update({ where: { id: msg.id }, data: { status: "read" } });
      } catch { /* */ }
    }, 4000);
    return NextResponse.json({
      id: msg.id, direction: "outbound", type: msg.type, body: msg.body,
      status: msg.status, fromMe: true, createdAt: msg.createdAt.toISOString(),
    });
  } catch {
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}
