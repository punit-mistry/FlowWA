import { db } from "../src/lib/db";

const companies = ["Acme Corp", "Globex", "Initech", "Umbrella", "Hooli", "Stark Industries", "Wayne Ent.", "Soylent", "Cyberdyne", "Massive Dyn."];
const tagsPool = ["vip", "lead", "customer", "prospect", "support", "newsletter", "wholesale", "retail"];

function pick<T>(arr: T[], i: number): T {
  return arr[i % arr.length];
}

async function main() {
  console.log("Seeding FlowWA database...");

  await db.message.deleteMany();
  await db.campaignLog.deleteMany();
  await db.campaign.deleteMany();
  await db.ticket.deleteMany();
  await db.flow.deleteMany();
  await db.chat.deleteMany();
  await db.contact.deleteMany();
  await db.session.deleteMany();
  await db.notification.deleteMany();
  await db.activityLog.deleteMany();
  await db.workspaceMember.deleteMany();
  await db.workspace.deleteMany();
  await db.user.deleteMany();

  const owner = await db.user.create({
    data: { email: "owner@flowwa.app", name: "Aarav Mehta", passwordHash: "$2a$10$placeholder", role: "owner" },
  });
  const agent1 = await db.user.create({
    data: { email: "priya@flowwa.app", name: "Priya Sharma", passwordHash: "$2a$10$placeholder", role: "agent" },
  });
  const agent2 = await db.user.create({
    data: { email: "rohan@flowwa.app", name: "Rohan Verma", passwordHash: "$2a$10$placeholder", role: "agent" },
  });

  const ws = await db.workspace.create({ data: { name: "FlowWA HQ", slug: "flowwa-hq", plan: "pro" } });
  await db.workspaceMember.createMany({
    data: [
      { workspaceId: ws.id, userId: owner.id, role: "owner", joinedAt: new Date() },
      { workspaceId: ws.id, userId: agent1.id, role: "agent", joinedAt: new Date() },
      { workspaceId: ws.id, userId: agent2.id, role: "agent", joinedAt: new Date() },
    ],
  });

  const sessionConnected = await db.session.create({
    data: {
      workspaceId: ws.id, userId: owner.id, label: "Sales Line", status: "connected",
      phoneNumber: "+91 98765 43210", pushName: "Aarav (FlowWA)", about: "Available",
      platform: "Android", battery: 82, connectedAt: new Date(Date.now() - 1000 * 60 * 60 * 26), lastSeen: new Date(),
    },
  });
  await db.session.create({
    data: { workspaceId: ws.id, userId: owner.id, label: "Support Line", status: "disconnected" },
  });

  const contactNames = [
    "Vikram Patel", "Sneha Reddy", "Arjun Nair", "Divya Iyer", "Karan Singh",
    "Ananya Bose", "Meera Joshi", "Aditya Rao", "Ishaan Gupta", "Kavya Menon",
    "Rahul Khanna", "Pooja Bhatt", "Siddharth Das", "Nisha Agarwal", "Varun Malhotra",
    "Tara Krishnan", "Dev Sachdeva", "Riya Kapoor", "Nikhil Chopra", "Sara Mathew",
    "Aman Khurana", "Leena Nair", "Yash Bhatia", "Zara Sheikh", "Rohan Pillai",
  ];

  const contacts = [];
  for (let i = 0; i < contactNames.length; i++) {
    const name = contactNames[i];
    const phone = `+91 9${String(8000000000 + i * 137911).slice(0, 9)}`;
    const c = await db.contact.create({
      data: {
        workspaceId: ws.id,
        userId: i % 3 === 0 ? agent1.id : i % 3 === 1 ? agent2.id : null,
        name, phone,
        email: `${name.toLowerCase().replace(/ /g, ".")}@${pick(companies, i).toLowerCase().replace(/[^a-z]/g, "")}.com`,
        company: pick(companies, i),
        tags: JSON.stringify([pick(tagsPool, i), pick(tagsPool, i + 2)]),
        notes: i % 4 === 0 ? "Prefers WhatsApp over calls." : null,
        lastMessageAt: new Date(Date.now() - i * 1000 * 60 * 37),
        totalMessages: Math.floor(Math.random() * 80) + 1,
        optOut: i % 11 === 0,
      },
    });
    contacts.push(c);
  }

  const chatSeedBodies = [
    "Hi, I'd like to know more about your premium plan",
    "Sure! Our premium plan includes unlimited broadcasts and 5 WhatsApp numbers.",
    "That sounds great. Can you share the pricing?",
    "Absolutely. It's ₹2,999/month or ₹29,990/year (2 months free).",
    "Perfect, I'll discuss with my team and get back.",
    "Thank you! Let me know if you have any questions 😊",
    "Is there a free trial available?",
    "Yes, 14-day free trial, no card required.",
    "Awesome, signing up now!",
  ];
  const chatStatuses = ["open", "pending", "resolved", "closed", "open", "pending", "open"];
  for (let i = 0; i < 12; i++) {
    const contact = contacts[i];
    const chat = await db.chat.create({
      data: {
        workspaceId: ws.id, sessionId: sessionConnected.id, contactId: contact.id,
        assignedId: i % 2 === 0 ? agent1.id : agent2.id,
        status: chatStatuses[i % chatStatuses.length], pinned: i < 2, archived: false,
        unread: i < 5 ? Math.floor(Math.random() * 4) : 0,
        lastMessage: pick(chatSeedBodies, i), lastMessageAt: new Date(Date.now() - i * 1000 * 60 * 23),
      },
    });
    const msgCount = 4 + (i % 4);
    for (let j = 0; j < msgCount; j++) {
      const fromMe = j % 2 === 1;
      await db.message.create({
        data: {
          chatId: chat.id, direction: fromMe ? "outbound" : "inbound", type: "text",
          body: pick(chatSeedBodies, j + i),
          status: fromMe ? (j < msgCount - 1 ? "read" : "delivered") : "sent",
          fromMe, createdAt: new Date(Date.now() - (msgCount - j) * 1000 * 60 * 5 - i * 1000 * 60),
        },
      });
    }
  }

  const campaignTemplates = [
    { name: "Diwali Mega Sale Blast", message: "🪔 Happy Diwali {{name}}! Get 40% off everything at {{company}}. Use code FESTIVE40. Offer valid till midnight!", status: "completed", total: 5420, sent: 5420, delivered: 5398, read: 4810, failed: 22 },
    { name: "New Product Launch", message: "Hi {{name}}, we just launched our new collection! Be the first to shop 👉 flowwa.app/new", status: "running", total: 3200, sent: 1872, delivered: 1801, read: 1245, failed: 18 },
    { name: "Payment Reminder Q4", message: "Reminder: Your invoice #INV-{{phone}} is due. Pay now to avoid late fees.", status: "queued", total: 890, sent: 0, delivered: 0, read: 0, failed: 0 },
    { name: "Weekend Flash Sale", message: "⚡ Flash Sale! 24 hours only. {{name}}, your exclusive 25% code: WEEKEND25", status: "draft", total: 0, sent: 0, delivered: 0, read: 0, failed: 0 },
    { name: "Customer Feedback Survey", message: "Hi {{name}}, how was your experience with us? Reply 1-5 ⭐", status: "completed", total: 1200, sent: 1200, delivered: 1198, read: 980, failed: 2 },
  ];
  for (let i = 0; i < campaignTemplates.length; i++) {
    const t = campaignTemplates[i];
    await db.campaign.create({
      data: {
        workspaceId: ws.id, sessionId: sessionConnected.id, name: t.name, message: t.message,
        recipients: "[]", variables: "{}", status: t.status,
        delayMin: 2000 + i * 500, delayMax: 5000 + i * 500,
        total: t.total, sent: t.sent, delivered: t.delivered, read: t.read, failed: t.failed,
        createdAt: new Date(Date.now() - i * 1000 * 60 * 60 * 14),
      },
    });
  }

  const flows = [
    { name: "Support Ticket Bot", description: "Collect issue details and auto-create tickets", status: "published", runs: 1842, templateKey: "support_ticket" },
    { name: "Restaurant Booking", description: "Table reservations with date/time validation", status: "published", runs: 932, templateKey: "restaurant_booking" },
    { name: "Lead Qualification", description: "Score and route inbound leads to sales", status: "draft", runs: 0, templateKey: "lead_collection" },
    { name: "Feedback Survey", description: "Post-purchase NPS survey", status: "published", runs: 567, templateKey: "feedback_survey" },
  ];
  for (let i = 0; i < flows.length; i++) {
    const f = flows[i];
    await db.flow.create({
      data: {
        workspaceId: ws.id, name: f.name, description: f.description, status: f.status,
        runs: f.runs, templateKey: f.templateKey,
        trigger: JSON.stringify({ type: i === 0 ? "keyword" : "first_message", match: i === 0 ? "support,help,ticket" : "", matchMode: "contains" }),
        nodes: i === 0 ? JSON.stringify([
          { id: "start-1", type: "custom", position: { x: 320, y: 40 }, data: { type: "start", label: "Trigger", config: {} } },
          { id: "input-2", type: "custom", position: { x: 320, y: 180 }, data: { type: "input", label: "Ask Name", config: { text: "What's your name?", variable: "user_name", inputType: "text" } } },
          { id: "input-3", type: "custom", position: { x: 320, y: 320 }, data: { type: "input", label: "Ask Email", config: { text: "What's your email?", variable: "user_email", inputType: "text" } } },
          { id: "input-4", type: "custom", position: { x: 320, y: 460 }, data: { type: "input", label: "Ask Problem", config: { text: "Please describe your issue", variable: "issue", inputType: "text" } } },
          { id: "raiseTicket-5", type: "custom", position: { x: 320, y: 600 }, data: { type: "raiseTicket", label: "Create Ticket", config: { subject: "Support: {{issue}}", category: "support", priority: "normal" } } },
          { id: "message-6", type: "custom", position: { x: 320, y: 740 }, data: { type: "message", label: "Thank You", config: { text: "Thank you {{user_name}}! Your ticket has been created.\n\n📋 *Summary*\nName: {{user_name}}\nEmail: {{user_email}}\nIssue: {{issue}}\nTicket: {{ticket_id}}\n\nWe'll get back to you soon!" } } },
          { id: "end-7", type: "custom", position: { x: 320, y: 880 }, data: { type: "end", label: "End", config: {} } },
        ]) : "[]",
        edges: i === 0 ? JSON.stringify([
          { id: "e-start-1-input-2", source: "start-1", target: "input-2", type: "smoothstep", animated: true },
          { id: "e-input-2-input-3", source: "input-2", target: "input-3", type: "smoothstep", animated: true },
          { id: "e-input-3-input-4", source: "input-3", target: "input-4", type: "smoothstep", animated: true },
          { id: "e-input-4-raiseTicket-5", source: "input-4", target: "raiseTicket-5", type: "smoothstep", animated: true },
          { id: "e-raiseTicket-5-message-6", source: "raiseTicket-5", target: "message-6", type: "smoothstep", animated: true },
          { id: "e-message-6-end-7", source: "message-6", target: "end-7", type: "smoothstep", animated: true },
        ]) : "[]",
      },
    });
  }

  const ticketSubjects = [
    "Order not delivered", "Wrong item received", "Payment failed but amount deducted", "Cannot login to account",
    "Request refund for order #4521", "Need invoice copy", "Product damaged on arrival", "Bulk pricing inquiry",
    "Change shipping address", "Subscription cancellation", "WhatsApp broadcast not working", "Feature request: CRM sync",
  ];
  const cats = ["billing", "delivery", "technical", "product", "account", "sales"];
  const prios = ["low", "normal", "high", "urgent"];
  const tstatus = ["open", "pending", "resolved", "closed", "escalated"];
  for (let i = 0; i < ticketSubjects.length; i++) {
    const contact = contacts[i % contacts.length];
    const status = tstatus[i % tstatus.length];
    await db.ticket.create({
      data: {
        workspaceId: ws.id, assignedId: i % 2 === 0 ? agent1.id : agent2.id, chatId: null, flowId: null,
        ticketNo: `TKT-${String(100 + i).padStart(6, "0")}`,
        subject: ticketSubjects[i], category: cats[i % cats.length], priority: prios[i % prios.length],
        status, contactName: contact.name, contactEmail: contact.email, contactPhone: contact.phone,
        description: `Customer reported: ${ticketSubjects[i]}. Please investigate and respond within SLA.`,
        notes: JSON.stringify([]),
        history: JSON.stringify([{ at: new Date().toISOString(), action: "created", by: "system" }]),
        closedAt: status === "closed" ? new Date(Date.now() - i * 1000 * 60 * 30) : null,
        createdAt: new Date(Date.now() - i * 1000 * 60 * 60 * 7),
        updatedAt: new Date(Date.now() - i * 1000 * 60 * 30),
      },
    });
  }

  const acts = [
    { type: "session.connected", message: "Sales Line connected (+91 98765 43210)" },
    { type: "campaign.sent", message: "Campaign 'Diwali Mega Sale Blast' completed — 5,420 sent" },
    { type: "flow.published", message: "Flow 'Support Ticket Bot' published (v3)" },
    { type: "ticket.created", message: "Ticket TKT-000112 created — Order not delivered" },
    { type: "chat.assigned", message: "Priya Sharma assigned to 3 conversations" },
    { type: "campaign.failed", message: "18 messages failed in 'New Product Launch' — retrying" },
    { type: "contact.imported", message: "Imported 240 contacts from CSV" },
    { type: "ticket.resolved", message: "Ticket TKT-000108 resolved by Rohan Verma" },
  ];
  for (let i = 0; i < acts.length; i++) {
    const a = acts[i];
    await db.activityLog.create({
      data: { workspaceId: ws.id, userId: i % 2 === 0 ? owner.id : agent1.id, type: a.type, message: a.message, meta: "{}", createdAt: new Date(Date.now() - i * 1000 * 60 * 17) },
    });
  }

  const notifs = [
    { title: "Campaign completed", body: "Diwali Mega Sale Blast finished with 99.6% delivery", type: "success" },
    { title: "New ticket", body: "TKT-000112 — Order not delivered (urgent)", type: "warning" },
    { title: "Session healthy", body: "Sales Line is connected and stable", type: "info" },
    { title: "18 messages failed", body: "Auto-retry scheduled in 2 minutes", type: "error" },
  ];
  for (const n of notifs) {
    await db.notification.create({ data: { ...n, read: false } });
  }

  console.log("Seed complete.");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await db.$disconnect(); });
