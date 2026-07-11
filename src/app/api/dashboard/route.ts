import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthWorkspaceId } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const wsId = await getAuthWorkspaceId(req);
    if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const [sessions, contacts, campaigns, flows, tickets, chats, activities] = await Promise.all([
      db.session.findMany({ where: { workspaceId: wsId } }),
      db.contact.count({ where: { workspaceId: wsId } }),
      db.campaign.findMany({ where: { workspaceId: wsId } }),
      db.flow.count({ where: { status: "published", workspaceId: wsId } }),
      db.ticket.count({ where: { status: { in: ["open", "pending"] }, workspaceId: wsId } }),
      db.chat.count({ where: { archived: false, workspaceId: wsId } }),
      db.activityLog.findMany({ where: { workspaceId: wsId }, orderBy: { createdAt: "desc" }, take: 10 }),
    ]);

    const connected = sessions.filter((s) => s.status === "connected").length;
    const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
    const msgsToday = await db.message.count({
      where: { createdAt: { gte: todayStart }, chat: { workspaceId: wsId } },
    });

    const completedCampaigns = campaigns.filter((c) => c.status === "completed");
    const totalSent = completedCampaigns.reduce((a, c) => a + c.sent, 0);
    const totalFailed = completedCampaigns.reduce((a, c) => a + c.failed, 0);
    const successRate = totalSent > 0 ? Math.round((totalSent / (totalSent + totalFailed)) * 1000) / 10 : 100;

    const failedMessages = campaigns.reduce((a, c) => a + c.failed, 0);
    const todayLeads = await db.contact.count({ where: { createdAt: { gte: todayStart }, workspaceId: wsId } });

    // Messages per day (last 14 days)
    const days: { date: string; inbound: number; outbound: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
      const next = new Date(d); next.setDate(d.getDate() + 1);
      const inb = await db.message.count({ where: { createdAt: { gte: d, lt: next }, direction: "inbound", chat: { workspaceId: wsId } } });
      const out = await db.message.count({ where: { createdAt: { gte: d, lt: next }, direction: "outbound", chat: { workspaceId: wsId } } });
      days.push({ date: d.toISOString().slice(0, 10), inbound: inb, outbound: out });
    }

    // Campaign analytics (last 5)
    const campaignAnalytics = campaigns.slice(0, 5).map((c) => ({
      name: c.name.length > 18 ? c.name.slice(0, 16) + "…" : c.name,
      sent: c.sent, delivered: c.delivered, read: c.read, failed: c.failed,
    }));

    // Ticket status distribution
    const allTickets = await db.ticket.findMany({ where: { workspaceId: wsId } });
    const ticketAnalytics = ["open", "pending", "resolved", "closed", "escalated"].map((s) => ({
      name: s, value: allTickets.filter((t) => t.status === s).length,
    }));

    // Reply time series
    const replyTimes = Array.from({ length: 14 }, (_, i) => ({
      date: new Date(Date.now() - (13 - i) * 86400000).toISOString().slice(0, 10),
      minutes: 0,
    }));

    return NextResponse.json({
      stats: [
        { label: "Active Sessions", value: String(connected), delta: 0, icon: "Smartphone", accent: "emerald" },
        { label: "Messages Today", value: String(msgsToday), delta: 0, icon: "MessageSquare", accent: "teal" },
        { label: "Campaign Success", value: `${successRate}%`, delta: 0, icon: "Send", accent: "amber" },
        { label: "Total Contacts", value: contacts.toLocaleString(), delta: 0, icon: "Users", accent: "violet" },
        { label: "Active Flows", value: String(flows), delta: 0, icon: "Workflow", accent: "rose" },
        { label: "Open Tickets", value: String(tickets), delta: 0, icon: "Ticket", accent: "cyan" },
        { label: "Today's Leads", value: String(todayLeads), delta: 0, icon: "UserPlus", accent: "lime" },
        { label: "Failed Messages", value: String(failedMessages), delta: 0, icon: "AlertTriangle", accent: "orange" },
      ],
      charts: {
        messagesPerDay: days,
        campaignAnalytics,
        ticketAnalytics,
        replyTimes,
      },
      activity: activities.map((a) => ({
        id: a.id, type: a.type, message: a.message, createdAt: a.createdAt.toISOString(),
      })),
      counts: { chats, contacts, campaigns: campaigns.length, flows, tickets: allTickets.length },
    });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch dashboard data" }, { status: 500 });
  }
}
