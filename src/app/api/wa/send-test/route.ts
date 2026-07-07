import { NextRequest, NextResponse } from "next/server";

const WA_SERVICE = "http://127.0.0.1:3001";

// Proxy a test message send to the wa-service.
// Body: { sessionId, to, message? }
export async function POST(req: NextRequest) {
  const body = await req.json();
  if (!body.sessionId || !body.to) {
    return NextResponse.json({ error: "sessionId and to are required" }, { status: 400 });
  }
  try {
    const r = await fetch(`${WA_SERVICE}/send-test`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = await r.json();
    if (!r.ok) return NextResponse.json(data, { status: r.status });
    return NextResponse.json(data);
  } catch (e: any) {
    return NextResponse.json(
      { error: `WhatsApp service unreachable: ${e?.message}. Make sure the wa-service is running.` },
      { status: 503 }
    );
  }
}
