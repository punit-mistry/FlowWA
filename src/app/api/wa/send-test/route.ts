import { NextRequest, NextResponse } from "next/server";

const WA_SERVICE = "http://127.0.0.1:3002";

// Proxy a test message send to the wa-service.
// Body: { sessionId, to, message? }
export async function POST(req: NextRequest) {
  const body = await req.json();
  if (!body.sessionId || !body.to) {
    return NextResponse.json({ error: "sessionId and to are required" }, { status: 400 });
  }
  // 60s timeout — sending involves number validation + actual WhatsApp send
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try {
    const r = await fetch(`${WA_SERVICE}/send-test`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timer);
    const data = await r.json();
    if (!r.ok) return NextResponse.json(data, { status: r.status });
    return NextResponse.json(data);
  } catch (e: any) {
    clearTimeout(timer);
    if (e?.name === "AbortError") {
      return NextResponse.json(
        { error: "Request timed out after 60s. The WhatsApp connection may be syncing or hung. Try again in a few seconds." },
        { status: 504 }
      );
    }
    return NextResponse.json(
      { error: `WhatsApp service unreachable: ${e?.message}. Make sure the wa-service is running.` },
      { status: 503 }
    );
  }
}
