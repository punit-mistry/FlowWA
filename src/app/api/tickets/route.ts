import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeTicket } from "@/lib/serialize";
import { getAuthWorkspaceId } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const wsId = await getAuthWorkspaceId(req);
    if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");
    const where: any = { workspaceId: wsId };
    if (status && status !== "all") where.status = status;
    if (priority && priority !== "all") where.priority = priority;
    const tickets = await db.ticket.findMany({
      where,
      include: { assigned: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(tickets.map(serializeTicket));
  } catch {
    return NextResponse.json({ error: "Failed to fetch tickets" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const wsId = await getAuthWorkspaceId(req);
    if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const body = await req.json();
    const count = await db.ticket.count({ where: { workspaceId: wsId } });
    const ticket = await db.ticket.create({
      data: {
        workspaceId: wsId,
        ticketNo: `TKT-${String(count + 101).padStart(6, "0")}`,
        subject: body.subject,
        category: body.category ?? "general",
        priority: body.priority ?? "normal",
        status: "open",
        contactName: body.contactName,
        contactEmail: body.contactEmail,
        contactPhone: body.contactPhone,
        description: body.description,
        notes: JSON.stringify([]),
        history: JSON.stringify([{ at: new Date().toISOString(), action: "created", by: "system" }]),
      },
      include: { assigned: true },
    });
    return NextResponse.json(serializeTicket(ticket));
  } catch {
    return NextResponse.json({ error: "Failed to create ticket" }, { status: 500 });
  }
}
