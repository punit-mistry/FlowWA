// FlowWA WhatsApp Service — real whatsapp-web.js bridge
// Long-running process that manages WhatsApp Client instances per session.
// Exposes HTTP endpoints the Next.js API proxies to.

import { createServer } from "http";
import { Client, LocalAuth, type Message as WAMessage } from "whatsapp-web.js";
import puppeteer from "puppeteer";
import fs from "fs";

// CRITICAL: never let the service die from an unhandled rejection.
// Puppeteer/whatsapp-web.js throw async errors (TargetCloseError, etc.)
// during disconnects — we must swallow them to stay alive.
process.on("unhandledRejection", (reason) => {
  console.log("[wa-service] unhandledRejection (suppressed):", String(reason).slice(0, 200));
});
process.on("uncaughtException", (err) => {
  console.log("[wa-service] uncaughtException (suppressed):", String(err?.message || err).slice(0, 200));
});

const PORT = 3001;
const NEXTJS = "http://127.0.0.1:3000";

// Resolve Chrome executable (puppeteer v25 returns a Promise)
const chromePath = await puppeteer.executablePath();
console.log("[wa-service] Using Chrome at:", chromePath);

interface SessionState {
  client: Client | null;
  status: string;
  qr: string | null;
  info: { phoneNumber?: string; pushName?: string; platform?: string; battery?: number; about?: string } | null;
  ready: boolean;
  connectedAt: number | null;
  booting: boolean;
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

// Persist state changes to the Next.js DB so the UI reflects reality even
// without active polling.
async function syncToDb(id: string, state: SessionState) {
  try {
    await fetch(`${NEXTJS}/api/wa/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: id,
        status: state.status,
        phoneNumber: state.info?.phoneNumber,
        pushName: state.info?.pushName,
        platform: state.info?.platform,
        battery: state.info?.battery,
        about: state.info?.about,
        connectedAt: state.connectedAt,
      }),
    });
  } catch (e) {
    // best-effort; Next.js might be restarting
  }
}

async function startSession(id: string, force: boolean = false): Promise<SessionState> {
  const existing = sessions.get(id);
  if (existing && !force) {
    return existing;
  }
  if (existing?.booting) {
    return existing;
  }

  const state: SessionState = {
    client: null,
    status: "connecting",
    qr: null,
    info: null,
    ready: false,
    connectedAt: null,
    booting: true,
  };
  sessions.set(id, state);

  const client = new Client({
    authStrategy: new LocalAuth({ clientId: id, dataPath: "/home/z/my-project/.wa-auth" }),
    puppeteer: {
      executablePath: chromePath,
      headless: "new" as any,
      protocolTimeout: 60000,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
        "--disable-extensions",
        "--disable-software-rasterizer",
        "--disable-dev-profile",
        "--memory-pressure-off",
        "--aggressive-cache-discard",
        "--disable-background-networking",
        "--disable-background-timer-throttling",
        "--disable-renderer-backgrounding",
        "--disable-backgrounding-occluded-windows",
      ],
    },
  });
  state.client = client;

  client.on("qr", (qr: string) => {
    console.log(`[wa-service] [${id}] QR generated`);
    if (!state.ready) {
      state.status = "qr";
      state.qr = qr;
      syncToDb(id, state);
    }
  });

  client.on("loading_screen", (percent: string) => {
    // Don't override "connected" status — whatsapp-web.js emits loading_screen
    // during background re-syncs even after ready.
    if (!state.ready) {
      console.log(`[wa-service] [${id}] loading ${percent}%`);
      state.status = "connecting";
    }
  });

  client.on("authenticated", () => {
    console.log(`[wa-service] [${id}] authenticated`);
    if (!state.ready) {
      state.status = "connecting";
      state.qr = null;
      syncToDb(id, state);
    }
  });

  client.on("auth_failure", (msg: string) => {
    console.log(`[wa-service] [${id}] auth_failure: ${msg}`);
    state.status = "auth_failure";
    state.ready = false;
    state.booting = false;
    syncToDb(id, state);
  });

  client.on("ready", () => {
    console.log(`[wa-service] [${id}] ready! ✅`);
    state.status = "connected";
    state.ready = true;
    state.qr = null;
    state.booting = false;
    state.connectedAt = Date.now();
    syncToDb(id, state);

    // Fetch connected account info async (v1.34 API: no getInfo, use these).
    // Wrapped in try/catch + timeout so a hung page can't block the ready event.
    (async () => {
      try {
        const meWid = (client as any).info?.wid?._serialized ?? (client as any).info?.wid?.user;
        let phoneNumber: string | undefined;
        let pushName: string | undefined;
        let platform: string | undefined;
        if (meWid) {
          try {
            const me = await client.getContactById(meWid);
            phoneNumber = me?.number ? `+${me.number}` : undefined;
            pushName = me?.pushname ?? me?.name ?? undefined;
          } catch (e: any) {
            console.log(`[wa-service] [${id}] getContactById(self) failed: ${e?.message}`);
          }
        }
        // Fallback: try reading from client.info
        if (!phoneNumber && (client as any).info?.wid?.user) {
          phoneNumber = `+${(client as any).info.wid.user}`;
        }
        pushName = pushName ?? (client as any).info?.pushname ?? (client as any).info?.name;
        platform = (client as any).info?.platform ?? (client as any).info?.os ?? "WhatsApp Web";
        state.info = { phoneNumber, pushName, platform };
        console.log(`[wa-service] [${id}] info:`, JSON.stringify(state.info));
        syncToDb(id, state);
      } catch (e: any) {
        console.log(`[wa-service] [${id}] info fetch failed: ${e?.message}`);
      }
    })();
  });

  client.on("change_state", (stateCode: string) => {
    console.log(`[wa-service] [${id}] change_state: ${stateCode}`);
    // Don't change our status on state changes — keep "connected" as long as
    // the client exists. WhatsApp Web state changes are transient.
  });

  client.on("disconnected", (reason: string) => {
    console.log(`[wa-service] [${id}] disconnected: ${reason}`);
    const wasLogout = reason === "LOGOUT" || reason === "NAVIGATION";
    state.status = wasLogout ? "logged_out" : "disconnected";
    state.ready = false;
    state.qr = null;
    state.connectedAt = null;
    state.booting = false;
    if (wasLogout) {
      state.info = null;
    }
    syncToDb(id, state);
    // Destroy the puppeteer browser to free memory. Wrap in promise + timeout
    // because destroy() can throw TargetCloseError if the browser is already dead.
    Promise.race([
      new Promise<void>((resolve) => {
        try { client.destroy().then(() => resolve()).catch(() => resolve()); } catch { resolve(); }
      }),
      new Promise<void>((resolve) => setTimeout(resolve, 3000)),
    ]).finally(() => { state.client = null; });
    // On LOGOUT, purge the saved auth so the next start produces a fresh QR.
    if (wasLogout) {
      console.log(`[wa-service] [${id}] LOGOUT — purging saved auth for fresh QR`);
      try {
        const authDir = `/home/z/my-project/.wa-auth/session-${id}`;
        fs.rmSync(authDir, { recursive: true, force: true });
      } catch {}
    }
  });

  client.on("message", (msg: WAMessage) => {
    try {
      fetch(`${NEXTJS}/api/wa/webhook`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: id,
          from: msg.from,
          fromMe: msg.fromMe,
          body: msg.body,
          timestamp: msg.timestamp,
          type: msg.type,
        }),
      }).catch(() => {});
    } catch {}
  });

  try {
    console.log(`[wa-service] [${id}] initializing...`);
    state.booting = true;
    await client.initialize();
  } catch (e: any) {
    console.log(`[wa-service] [${id}] init error: ${e?.message}`);
    state.status = "auth_failure";
    state.booting = false;
    syncToDb(id, state);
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

// Helper: validate a number is on WhatsApp, then send with a 45s timeout.
// Throws a clear error if the number isn't registered or the page hangs.
async function doSend(s: SessionState, phone: string, message: string) {
  const client = s.client!;
  console.log(`[wa-service] sending to ${phone} ...`);

  // Step 1: validate the number is registered on WhatsApp (15s timeout)
  let registered: any = null;
  try {
    registered = await withTimeout(client.getNumberId(phone), 15000, "number lookup");
  } catch (e: any) {
    throw new Error(`Could not verify number ${phone}: ${e?.message}. The number may not be on WhatsApp or the connection is unstable.`);
  }
  if (!registered) {
    throw new Error(`Number ${phone} is not registered on WhatsApp. Check the country code.`);
  }
  const chatId = registered._serialized ?? `${phone}@c.us`;

  // Step 2: send the message (45s timeout — send can be slow on first message)
  let sent: any = null;
  try {
    sent = await withTimeout(client.sendMessage(chatId, message), 45000, "sendMessage");
  } catch (e: any) {
    throw new Error(`Send failed to ${phone}: ${e?.message}. Try again — the WhatsApp Web page may be syncing.`);
  }
  console.log(`[wa-service] ✅ sent to ${phone} (msg ${sent?.id?._serialized ?? "?"})`);
  return {
    ok: true,
    to: phone,
    chatId,
    registeredName: registered.name ?? null,
    messageId: sent?.id?._serialized ?? null,
  };
}

// Promise.race timeout helper
function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${ms / 1000}s`)), ms)
    ),
  ]);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "", `http://localhost:${PORT}`);
  const path = url.pathname;

  if (path === "/health" && req.method === "GET") {
    return send(res, 200, { ok: true, sessions: sessions.size, port: PORT });
  }

  // Start / get session
  if (path.startsWith("/session/") && (req.method === "POST" || req.method === "GET")) {
    const id = decodeURIComponent(path.split("/session/")[1]);
    if (req.method === "GET") {
      const s = sessions.get(id);
      if (!s) return send(res, 404, { error: "Session not found", status: "disconnected" });
      return send(res, 200, {
        id,
        status: s.status,
        qr: s.qr,
        info: s.info,
        connectedAt: s.connectedAt,
        ready: s.ready,
      });
    }
    // POST — start session
    const body = await readBody(req).catch(() => ({}));
    const state = await startSession(id, body.force === true);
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
      ready: s.ready,
    }));
    return send(res, 200, list);
  }

  // Send a message
  // Send a message — validates the number is on WhatsApp, then sends with a
  // 45s timeout so a hung Puppeteer page can't hold the request forever.
  if (path === "/send" && req.method === "POST") {
    const body = await readBody(req);
    const s = sessions.get(body.sessionId);
    if (!s?.client || !s.ready) {
      return send(res, 400, { error: "Session not ready. Connect WhatsApp first.", status: s?.status ?? "unknown" });
    }
    const phone = String(body.to || "").replace(/[^\d]/g, "");
    if (phone.length < 8) {
      return send(res, 400, { error: "Invalid number. Include country code, e.g. 918286075880" });
    }
    if (!body.message || !body.message.trim()) {
      return send(res, 400, { error: "Message is empty" });
    }
    try {
      const result = await doSend(s, phone, body.message);
      return send(res, 200, result);
    } catch (e: any) {
      console.log(`[wa-service] send error: ${e?.message}`);
      return send(res, 500, { error: e?.message });
    }
  }

  // Send a test message (quick test with default text)
  if (path === "/send-test" && req.method === "POST") {
    const body = await readBody(req);
    const s = sessions.get(body.sessionId);
    if (!s?.client || !s.ready) {
      return send(res, 400, { error: "Session not ready. Scan QR and connect first." });
    }
    const phone = String(body.to || "").replace(/[^\d]/g, "");
    if (phone.length < 8) {
      return send(res, 400, { error: "Invalid number. Include country code, e.g. 918286075880" });
    }
    const testMsg = body.message?.trim() || "✅ FlowWA test message — your WhatsApp connection is working!";
    try {
      const result = await doSend(s, phone, testMsg);
      return send(res, 200, result);
    } catch (e: any) {
      console.log(`[wa-service] send-test error: ${e?.message}`);
      return send(res, 500, { error: e?.message });
    }
  }

  // Get a session's info — uses client.info (getInfo removed in v1.34)
  if (path.startsWith("/info/") && req.method === "GET") {
    const id = decodeURIComponent(path.split("/info/")[1]);
    const s = sessions.get(id);
    if (!s?.client || !s.ready) {
      return send(res, 400, { error: "Session not ready" });
    }
    try {
      const info = (s.client as any).info ?? null;
      return send(res, 200, { info, state: s.info });
    } catch (e: any) {
      return send(res, 500, { error: e?.message });
    }
  }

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
  console.log("  POST   /send          send a message {sessionId, to, message}");
  console.log("  POST   /send-test     quick test {sessionId, to, message?}");
  console.log("  GET    /info/:id      get session info");
  console.log("  GET    /health        health check");
});
