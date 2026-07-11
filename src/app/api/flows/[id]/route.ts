import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeFlow } from "@/lib/serialize";
import { getAuthWorkspaceId } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const wsId = await getAuthWorkspaceId(req);
    if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const { id } = await params;
    const f = await db.flow.findFirst({ where: { id, workspaceId: wsId } });
    if (!f) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(serializeFlow(f));
  } catch {
    return NextResponse.json({ error: "Failed to fetch flow" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const wsId = await getAuthWorkspaceId(req);
    if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const { id } = await params;
    const body = await req.json();
    const f = await db.flow.update({
      where: { id, workspaceId: wsId },
      data: {
        name: body.name,
        description: body.description,
        nodes: JSON.stringify(body.nodes ?? []),
        edges: JSON.stringify(body.edges ?? []),
        trigger: JSON.stringify(body.trigger ?? { type: "first_message" }),
        status: body.status ?? "draft",
        version: { increment: 1 },
      },
    });
    return NextResponse.json(serializeFlow(f));
  } catch {
    return NextResponse.json({ error: "Failed to update flow" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const wsId = await getAuthWorkspaceId(req);
    if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const { id } = await params;
    await db.flow.delete({ where: { id, workspaceId: wsId } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete flow" }, { status: 500 });
  }
}
