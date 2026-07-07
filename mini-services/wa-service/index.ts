// FlowWA WhatsApp Service — real whatsapp-web.js bridge
// Long-running process that manages WhatsApp Client instances per session.
// Exposes HTTP endpoints the Next.js API proxies to.

import { createServer } from "http";
import { Client, LocalAuth, type Message as WAMessage } from "whatsapp-web.js";
import puppeteer from "puppeteer";

const PORT = 3001;

// Resolve Chrome executable (puppeteer v25 returns a Promise)
const chromePath = await puppeteer.executablePath();
console.log("[wa-service] Using Chrome at:", chromePath);

interface SessionState {
  client: Client | null;
  status: string;
  qr: string | null;
  info: { phoneNumber?: string; pushName?: string; platform?: string } | null;
  ready: boolean;
  connectedAt: number | null;
}

const sessions = new Map<string, SessionState>();

function send(res: any, code: number, body: unknown) {
  const data = JSON.stringify(body);
  res.writeHead(code, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  res.end(data);
}

async function readBody(req: any): Promise<any> {
  return new Promise((resolve) => {
    let buf = "";
    req.on("data", (c: Buffer) => (buf += c.toString()));
    req.on("end", () => {
      try {
        resolve(buf ? JSON.parse(buf) : {});
      } catch {
        resolve({});
      }
    });
  });
}

async function startSession(id: string): Promise<SessionState> {
  if (sessions.has(id)) {
    const existing = sessions.get(id)!;
    // If it has a pending QR, return it
    if (existing.status === "qr" && existing.qr) return existing;
    return existing;
  }

  const state: SessionState = {
    client: null,
    status: "connecting",
    qr: null,
    info: null,
    ready: false,
    connectedAt: null,
  };
  sessions.set(id, state);

  const client = new Client({
    authStrategy: new LocalAuth({ clientId: id, dataPath: "/home/z/my-project/.wa-auth" }),
    puppeteer: {
      executablePath: chromePath,
      headless: "new" as any,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
        "--disable-extensions",
        "--disable-software-rasterizer",
        "--disable-dev-profile",
        "--memory-pressure-off",
      ],
    },
  });
  state.client = client;

  client.on("qr", (qr: string) => {
    console.log(`[wa-service] [${id}] QR generated`);
    state.status = "qr";
    state.qr = qr;
  });

  client.on("loading_screen", (percent: string) => {
    console.log(`[wa-service] [${id}] loading ${percent}%`);
    state.status = "connecting";
  });

  client.on("authenticated", () => {
    console.log(`[wa-service] [${id}] authenticated`);
    state.status = "connecting";
    state.qr = null;
  });

  client.on("auth_failure", (msg: string) => {
    console.log(`[wa-service] [${id}] auth_failure: ${msg}`);
    state.status = "auth_failure";
  });

  client.on("ready", () => {
    console.log(`[wa-service] [${id}] ready!`);
    const info = client.getInfo();
    state.status = "connected";
    state.ready = true;
    state.qr = null;
    state.connectedAt = Date.now();
    state.info = {
      phoneNumber: info?.wid?.user ? `+${info.wid.user}` : undefined,
      pushName: info?.pushname,
      platform: info?.platform,
    };
  });

  client.on("disconnected", (reason: string) => {
    console.log(`[wa-service] [${id}] disconnected: ${reason}`);
    state.status = reason === "NAVIGATION" ? "logged_out" : "disconnected";
    state.ready = false;
    state.qr = null;
    state.connectedAt = null;
    sessions.delete(id);
  });

  client.on("message", (msg: WAMessage) => {
    // Forward to Next.js via webhook (best-effort)
    try {
      const body = JSON.stringify({
        sessionId: id,
        from: msg.from,
        body: msg.body,
        timestamp: msg.timestamp,
      });
      fetch("http://localhost:3000/api/wa/webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      }).catch(() => {});
    } catch {}
  });

  try {
    console.log(`[wa-service] [${id}] initializing...`);
    await client.initialize();
  } catch (e: any) {
    console.log(`[wa-service] [${id}] init error: ${e?.message}`);
    state.status = "auth_failure";
  }

  return state;
}

async function stopSession(id: string) {
  const s = sessions.get(id);
  if (s?.client) {
    try {
      await s.client.destroy();
    } catch {}
  }
  sessions.delete(id);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "", `http://localhost:${PORT}`);
  const path = url.pathname;

  // Health
  if (path === "/health" && req.method === "GET") {
    return send(res, 200, { ok: true, sessions: sessions.size, port: PORT });
  }

  // Start / get session
  if (path.startsWith("/session/") && (req.method === "POST" || req.method === "GET")) {
    const id = decodeURIComponent(path.split("/session/")[1]);
    if (req.method === "GET") {
      const s = sessions.get(id);
      if (!s) return send(res, 404, { error: "Session not found" });
      return send(res, 200, {
        id,
        status: s.status,
        qr: s.qr,
        info: s.info,
        connectedAt: s.connectedAt,
      });
    }
    // POST — start session
    const state = await startSession(id);
    return send(res, 200, {
      id,
      status: state.status,
      qr: state.qr,
      info: state.info,
      connectedAt: state.connectedAt,
    });
  }

  // Stop session
  if (path.startsWith("/session/") && req.method === "DELETE") {
    const id = decodeURIComponent(path.split("/session/")[1]);
    await stopSession(id);
    return send(res, 200, { ok: true });
  }

  // List sessions
  if (path === "/sessions" && req.method === "GET") {
    const list = Array.from(sessions.entries()).map(([id, s]) => ({
      id,
      status: s.status,
      qr: s.qr,
      info: s.info,
      connectedAt: s.connectedAt,
    }));
    return send(res, 200, list);
  }

  // Send a message (dev/test endpoint)
  if (path === "/send" && req.method === "POST") {
    const body = await readBody(req);
    const s = sessions.get(body.sessionId);
    if (!s?.client || !s.ready) return send(res, 400, { error: "Session not ready" });
    try {
      const chatId = body.to.includes("@") ? body.to : `${body.to}@c.us`;
      await s.client.sendMessage(chatId, body.message);
      return send(res, 200, { ok: true });
    } catch (e: any) {
      return send(res, 500, { error: e?.message });
    }
  }

  // CORS preflight
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    return res.end();
  }

  send(res, 404, { error: "Not found", path });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`[wa-service] FlowWA WhatsApp bridge listening on http://127.0.0.1:${PORT}`);
  console.log("[wa-service] Endpoints:");
  console.log("  POST   /session/:id   start (returns real QR)");
  console.log("  GET    /session/:id   poll status + qr");
  console.log("  DELETE /session/:id   disconnect + destroy");
  console.log("  GET    /sessions      list active");
  console.log("  GET    /health        health check");
});
