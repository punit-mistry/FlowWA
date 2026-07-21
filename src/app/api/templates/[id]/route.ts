import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthWorkspaceId } from "@/lib/auth";

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const wsId = await getAuthWorkspaceId(req);
  if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const template = await db.aITemplate.findUnique({ where: { id } });
  if (!template) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (template.workspaceId !== wsId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await db.aITemplate.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
