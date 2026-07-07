import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const filter = searchParams.get("filter") ?? "all";
    const q = searchParams.get("q") ?? "";

    const where: any = { archived: false };
    if (filter === "unread") where.unread = { gt: 0 };
    if (filter === "pinned") where.pinned = true;
    if (filter === "open") where.status = "open";

    const chats = await db.chat.findMany({
      where,
      include: { contact: true, assigned: true, messages: { orderBy: { createdAt: "desc" }, take: 1 } },
      orderBy: [{ pinned: "desc" }, { lastMessageAt: "desc" }],
    });

    let result = chats.map((ch) => ({
      id: ch.id,
      contactId: ch.contactId,
      contactName: ch.contact?.name ?? "Unknown",
      contactPhone: ch.contact?.phone ?? "",
      status: ch.status,
      pinned: ch.pinned,
      archived: ch.archived,
      unread: ch.unread,
      lastMessage: ch.lastMessage,
      lastMessageAt: ch.lastMessageAt?.toISOString(),
      assignedAgent: ch.assigned?.name ?? null,
      avatarColor: `hsl(${(ch.id.charCodeAt(0) * 7) % 360} 65% 50%)`,
    }));
    if (q) result = result.filter((c) => c.contactName.toLowerCase().includes(q.toLowerCase()) || c.contactPhone.includes(q));
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Failed to fetch chats" }, { status: 500 });
  }
}
