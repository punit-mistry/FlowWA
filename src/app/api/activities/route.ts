import { NextResponse } from "next/server";
import { db } from "@/lib/serialize";

export async function GET() {
  const activities = await db.activityLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 30,
  });
  return NextResponse.json(activities.map((a) => ({
    id: a.id, type: a.type, message: a.message, createdAt: a.createdAt.toISOString(),
  })));
}
