import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { executeFlow } from "@/lib/flow-engine";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { sessionId, from, fromMe, body: msgBody, timestamp, type: msgType, phoneNum } = body;
  console.log(body,"skdfnksjdfn");
  if (fromMe || !sessionId || !from) {
    return NextResponse.json({ ok: true });
  }

  try {
    const phone = (phoneNum || from).replace(/[^\d]/g, "");
    let contact = await db.contact.findFirst({
      where: { phone: { contains: phone.slice(-10) } },
    });
    if (!contact) {
      contact = await db.contact.create({
        data: {
          workspaceId: (await db.workspace.findFirst())?.id ?? "",
          name: phone,
          phone,
        },
      });
    }

    let chat = await db.chat.findFirst({
      where: { sessionId, contactId: contact.id },
    });
    if (!chat) {
      chat = await db.chat.create({
        data: {
          workspaceId: contact.workspaceId,
          sessionId,
          contactId: contact.id,
          lastMessage: msgBody,
          lastMessageAt: new Date(),
        },
      });
    } else {
      await db.chat.update({
        where: { id: chat.id },
        data: { lastMessage: msgBody, lastMessageAt: new Date(), unread: { increment: 1 } },
      });
    }

    await db.message.create({
      data: {
        chatId: chat.id,
        direction: "inbound",
        type: msgType || "text",
        body: msgBody || "",
        fromMe: false,
        status: "delivered",
        createdAt: timestamp ? new Date(timestamp * 1000) : new Date(),
      },
    });

    // If chat has a paused flow, resume it instead of checking triggers
    if (chat.flowState) {
      try {
        const state = JSON.parse(chat.flowState);
        if (state?.flowId) {
          const flow = await db.flow.findUnique({ where: { id: state.flowId } });
          if (flow) {
            console.log(`[webhook] resuming flow "${flow.name}" for message: "${msgBody}"`);
            await executeFlow(flow, { chatId: chat.id, contact, message: msgBody, sessionId, fromJid: from, phoneNum: phone }, state);
            console.log(`[webhook] flow "${flow.name}" resume complete`);
          } else {
            await db.chat.update({ where: { id: chat.id }, data: { flowState: "" } });
          }
        }
      } catch {
        await db.chat.update({ where: { id: chat.id }, data: { flowState: "" } });
      }
      return NextResponse.json({ ok: true });
    }

    // Check and execute published flows in the same workspace
    const session = await db.session.findUnique({ where: { id: sessionId } });
    const wsId = session?.workspaceId;
    const flows = await db.flow.findMany({
      where: { status: "published", workspaceId: wsId },
    });

    for (const flow of flows) {
      try {
        const trigger = JSON.parse(flow.trigger || "{}");
        const msgCount = await db.message.count({ where: { chatId: chat.id } });
        let shouldTrigger = false;

        switch (trigger.type) {
          case "every_message":
            shouldTrigger = true;
            break;
          case "first_message":
            shouldTrigger = msgCount <= 1;
            break;
          case "keyword": {
            const keywords = (trigger.value || trigger.match || "")
              .split(",")
              .map((k: string) => k.trim().toLowerCase())
              .filter(Boolean);
            const bodyLower = (msgBody || "").toLowerCase();
            const mode = trigger.matchMode || "contains";
            shouldTrigger = keywords.some((kw: string) => {
              switch (mode) {
                case "exact": return bodyLower === kw;
                case "regex": return new RegExp(kw, "i").test(bodyLower);
                case "starts_with": return bodyLower.startsWith(kw);
                case "ends_with": return bodyLower.endsWith(kw);
                default: return bodyLower.includes(kw);
              }
            });
            break;
          }
        }

        if (shouldTrigger) {
          console.log(`[webhook] flow "${flow.name}" triggered by message: "${msgBody}"`);
          await executeFlow(flow, { chatId: chat.id, contact, message: msgBody, sessionId, fromJid: from, phoneNum: phone });
          console.log(`[webhook] flow "${flow.name}" executed successfully`);
        }
      } catch (e: any) {
        console.error(`[webhook] flow execution error: ${e?.message}`);
      }
    }

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message }, { status: 500 });
  }
}
