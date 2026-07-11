import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthWorkspaceId } from "@/lib/auth";

const PLAN_LIMITS: Record<string, { sessions: number; messages: number; seats: number; label: string; price: string }> = {
  free:       { sessions: 2,   messages: 1_000,  seats: 5,   label: "Free",     price: "Free" },
  pro:        { sessions: 10,  messages: 50_000, seats: 10,  label: "Pro",      price: "₹2,499/mo" },
  enterprise: { sessions: 999, messages: 999_999, seats: 999, label: "Enterprise", price: "Custom" },
};

export async function GET(req: NextRequest) {
  try {
    const wsId = await getAuthWorkspaceId(req);
    if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const workspace = await db.workspace.findUnique({ where: { id: wsId } });
    if (!workspace) return NextResponse.json({ error: "No workspace found" }, { status: 404 });

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const plan = PLAN_LIMITS[workspace.plan] ?? PLAN_LIMITS.free;

    const [
      totalMessagesMonth,
      inboundMonth,
      outboundMonth,
      activeSessions,
      totalContacts,
      totalFlows,
      openTickets,
      totalChats,
      campaignsMonth,
      memberCount,
      flowRuns,
      failedMonth,
    ] = await Promise.all([
      db.message.count({ where: { createdAt: { gte: monthStart }, chat: { workspaceId: wsId } } }),
      db.message.count({ where: { createdAt: { gte: monthStart }, direction: "inbound", chat: { workspaceId: wsId } } }),
      db.message.count({ where: { createdAt: { gte: monthStart }, direction: "outbound", chat: { workspaceId: wsId } } }),
      db.session.count({ where: { status: "connected", workspaceId: wsId } }),
      db.contact.count({ where: { workspaceId: wsId } }),
      db.flow.count({ where: { status: "published", workspaceId: wsId } }),
      db.ticket.count({ where: { status: { in: ["open", "pending"] }, workspaceId: wsId } }),
      db.chat.count({ where: { archived: false, workspaceId: wsId } }),
      db.campaign.count({ where: { createdAt: { gte: monthStart }, workspaceId: wsId } }),
      db.workspaceMember.count({ where: { workspaceId: workspace.id } }),
      db.flow.aggregate({ _sum: { runs: true }, where: { workspaceId: workspace.id } }),
      db.message.count({ where: { createdAt: { gte: monthStart }, status: "failed", chat: { workspaceId: wsId } } }),
    ]);

    const percentage = Math.round((totalMessagesMonth / plan.messages) * 100);

    return NextResponse.json({
      plan: {
        id: workspace.plan,
        label: plan.label,
        price: plan.price,
      },
      usage: {
        messages: {
          used: totalMessagesMonth,
          limit: plan.messages,
          remaining: Math.max(0, plan.messages - totalMessagesMonth),
          percentage: Math.min(percentage, 100),
          inbound: inboundMonth,
          outbound: outboundMonth,
          failed: failedMonth,
        },
        sessions: {
          used: activeSessions,
          limit: plan.sessions,
          remaining: Math.max(0, plan.sessions - activeSessions),
          percentage: plan.sessions > 0 ? Math.round((activeSessions / plan.sessions) * 100) : 0,
        },
        seats: {
          used: memberCount,
          limit: plan.seats,
          remaining: Math.max(0, plan.seats - memberCount),
          percentage: plan.seats > 0 ? Math.round((memberCount / plan.seats) * 100) : 0,
        },
        campaignsThisMonth: campaignsMonth,
        flowRuns: flowRuns._sum.runs ?? 0,
        contacts: totalContacts,
        flows: totalFlows,
        tickets: openTickets,
        chats: totalChats,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch usage data" }, { status: 500 });
  }
}
