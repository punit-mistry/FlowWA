import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeContact } from "@/lib/serialize";
import { getAuthWorkspaceId } from "@/lib/auth";

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const wsId = await getAuthWorkspaceId(req);
    if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const { id } = await params;
    await db.contact.delete({ where: { id, workspaceId: wsId } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete contact" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const wsId = await getAuthWorkspaceId(req);
    if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const { id } = await params;
    const body = await req.json();
    const updated = await db.contact.update({
      where: { id, workspaceId: wsId },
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
