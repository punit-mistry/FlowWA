import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthWorkspaceId } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const wsId = await getAuthWorkspaceId(req);
    if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const activities = await db.activityLog.findMany({
      where: { workspaceId: wsId },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    return NextResponse.json(activities.map((a) => ({
      id: a.id, type: a.type, message: a.message, createdAt: a.createdAt.toISOString(),
    })));
  } catch {
    return NextResponse.json({ error: "Failed to fetch activities" }, { status: 500 });
  }
}
