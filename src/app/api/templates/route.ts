import { NextRequest, NextResponse } from "next/server";
import { db, serializeAITemplate } from "@/lib/serialize";
import { getAuthWorkspaceId, getAuthUserId } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const wsId = await getAuthWorkspaceId(req);
  if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const templates = await db.aITemplate.findMany({
    where: { workspaceId: wsId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(templates.map(serializeAITemplate));
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const wsId = await getAuthWorkspaceId(req);
  const userId = await getAuthUserId(req);
  if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { name, message, variables, industry, purpose } = body;

  if (!name || !message) {
    return NextResponse.json({ error: "name and message are required" }, { status: 400 });
  }

  const template = await db.aITemplate.create({
    data: {
      workspaceId: wsId,
      userId: userId ?? undefined,
      name,
      message,
      variables: JSON.stringify(variables ?? []),
      industry: industry ?? null,
      purpose: purpose ?? null,
    },
  });

  return NextResponse.json(serializeAITemplate(template));
}
