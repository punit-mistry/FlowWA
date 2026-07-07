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
        chatId: m.chatId,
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
    return NextResponse.json({ error: "Failed to fetch conversation" }, { status: 500 });
  }
}
