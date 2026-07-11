import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeContact, json } from "@/lib/serialize";
import { getAuthWorkspaceId } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const wsId = await getAuthWorkspaceId(req);
    if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") ?? "";
    const tag = searchParams.get("tag");

    const where: any = { workspaceId: wsId };
    if (q) {
      where.OR = [
        { name: { contains: q } },
        { phone: { contains: q } },
        { email: { contains: q } },
        { company: { contains: q } },
      ];
    }
    const contacts = await db.contact.findMany({
      where,
      include: { user: true },
      orderBy: { lastMessageAt: "desc" },
      take: 200,
    });

    let result = contacts.map(serializeContact);
    if (tag) result = result.filter((c) => c.tags.includes(tag));
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Failed to fetch contacts" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const wsId = await getAuthWorkspaceId(req);
    if (!wsId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const body = await req.json();
    if (Array.isArray(body.contacts)) {
      const created: string[] = [];
      for (const c of body.contacts) {
        const contact = await db.contact.create({
          data: {
            name: c.name ?? c.phone,
            phone: c.phone,
            email: c.email ?? null,
            company: c.company ?? null,
            tags: JSON.stringify(c.tags ?? []),
            workspaceId: wsId,
          },
        });
        created.push(contact.id);
      }
      return NextResponse.json({ created: created.length, ids: created });
    }
    const contact = await db.contact.create({
      data: {
        name: body.name,
        phone: body.phone,
        email: body.email ?? null,
        company: body.company ?? null,
        tags: JSON.stringify(body.tags ?? []),
        notes: body.notes ?? null,
        workspaceId: wsId,
      },
    });
    return NextResponse.json(serializeContact(contact));
  } catch {
    return NextResponse.json({ error: "Failed to create contact" }, { status: 500 });
  }
}
