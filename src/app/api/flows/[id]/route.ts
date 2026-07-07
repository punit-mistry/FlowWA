import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeFlow } from "@/lib/serialize";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const f = await db.flow.findUnique({ where: { id } });
    if (!f) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(serializeFlow(f));
  } catch {
    return NextResponse.json({ error: "Failed to fetch flow" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const f = await db.flow.update({
      where: { id },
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

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await db.flow.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete flow" }, { status: 500 });
  }
}
