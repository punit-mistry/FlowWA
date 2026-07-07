import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeTicket, json } from "@/lib/serialize";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const ticket = await db.ticket.findUnique({ where: { id } });
    if (!ticket) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const history = json<any[]>(ticket.history, []);
    history.push({ at: new Date().toISOString(), action: body.status ? `status→${body.status}` : `priority→${body.priority}`, by: body.by ?? "agent" });

    const updated = await db.ticket.update({
      where: { id },
      data: {
        status: body.status ?? ticket.status,
        priority: body.priority ?? ticket.priority,
        assignedId: body.assignedId ?? ticket.assignedId,
        closedAt: body.status === "closed" ? new Date() : ticket.closedAt,
        history: JSON.stringify(history),
        notes: body.notes ? JSON.stringify([...json<any[]>(ticket.notes, []), { at: new Date().toISOString(), text: body.notes, by: body.by ?? "agent" }]) : ticket.notes,
      },
      include: { assigned: true },
    });
    return NextResponse.json(serializeTicket(updated));
  } catch {
    return NextResponse.json({ error: "Failed to update ticket" }, { status: 500 });
  }
}
