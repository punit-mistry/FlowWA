import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeFlow } from "@/lib/serialize";
import { getAuthWorkspaceId } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const wsId = await getAuthWorkspaceId(req);
    if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const flows = await db.flow.findMany({ where: { workspaceId: wsId }, orderBy: { updatedAt: "desc" } });
    return NextResponse.json(flows.map(serializeFlow));
  } catch {
    return NextResponse.json({ error: "Failed to fetch flows" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const wsId = await getAuthWorkspaceId(req);
    if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const body = await req.json();
    const flow = await db.flow.create({
      data: {
        workspaceId: wsId,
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
