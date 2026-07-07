import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeContact } from "@/lib/serialize";

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await db.contact.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete contact" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const updated = await db.contact.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: body.name }),
        ...(body.phone !== undefined && { phone: body.phone }),
        ...(body.email !== undefined && { email: body.email }),
        ...(body.company !== undefined && { company: body.company }),
        ...(body.tags !== undefined && { tags: JSON.stringify(body.tags) }),
        ...(body.notes !== undefined && { notes: body.notes }),
        ...(body.optOut !== undefined && { optOut: body.optOut }),
      },
      include: { user: true },
    });
    return NextResponse.json(serializeContact(updated));
  } catch {
    return NextResponse.json({ error: "Failed to update contact" }, { status: 500 });
  }
}
