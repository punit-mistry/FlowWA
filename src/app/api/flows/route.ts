import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeFlow } from "@/lib/serialize";

export async function GET() {
  try {
    const flows = await db.flow.findMany({ orderBy: { updatedAt: "desc" } });
    return NextResponse.json(flows.map(serializeFlow));
  } catch {
    return NextResponse.json({ error: "Failed to fetch flows" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const ws = await db.workspace.findFirst();
    const flow = await db.flow.create({
      data: {
        workspaceId: ws?.id ?? "",
        name: body.name ?? "Untitled Flow",
        description: body.description ?? "",
        nodes: JSON.stringify(body.nodes ?? []),
        edges: JSON.stringify(body.edges ?? []),
        trigger: JSON.stringify(body.trigger ?? { type: "first_message" }),
        status: "draft",
        templateKey: body.templateKey ?? null,
      },
    });
    return NextResponse.json(serializeFlow(flow));
  } catch {
    return NextResponse.json({ error: "Failed to create flow" }, { status: 500 });
  }
}
