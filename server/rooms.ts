import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { IncomingMessage } from "node:http";
import type { Socket } from "node:net";
import { WebSocketServer, type WebSocket } from "ws";
import { publicOrigin } from "../shared/origin";
import { emptyRoom, reduce, snapshotOf, type ClientMsg, type RoomState } from "../shared/room";

export function lanOrigin(port: number): string | null {
  for (const entries of Object.values(os.networkInterfaces())) {
    for (const net of entries ?? []) {
      if (net.family === "IPv4" && !net.internal) return `http://${net.address}:${port}`;
    }
  }
  return null;
}

export function joinInfo(req: IncomingMessage, port: number): { origin: string; lan: string | null } {
  const origin = publicOrigin({
    host: req.headers.host,
    proto: "http",
    forwardedHost: header(req, "x-forwarded-host"),
    forwardedProto: header(req, "x-forwarded-proto"),
  });
  return { origin, lan: lanOrigin(port) };
}

function header(req: IncomingMessage, name: string): string | null {
  const value = req.headers[name];
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export function attachRooms(server: {
  on(event: "upgrade", listener: (req: IncomingMessage, socket: Socket, head: Buffer) => void): void;
}): void {
  const wss = new WebSocketServer({ noServer: true });
  const rooms = new Map<string, { state: RoomState; sockets: Set<WebSocket> }>();
  // Rooms are kept on disk so a server restart (or crash) mid-game does not send the TV
  // and phones back to a fresh lobby. Rooms nobody has touched for a day are dropped.
  const storeFile = process.env.ROOM_STORE || path.resolve(process.cwd(), ".rooms/rooms.json");
  const ROOM_TTL_MS = 24 * 60 * 60 * 1000;
  const touched = new Map<string, number>();
  try {
    const saved = JSON.parse(fs.readFileSync(storeFile, "utf8")) as Record<string, { state: RoomState; touched: number }>;
    for (const [code, entry] of Object.entries(saved)) {
      if (!entry?.state || Date.now() - (entry.touched ?? 0) > ROOM_TTL_MS) continue;
      rooms.set(code, { state: entry.state, sockets: new Set() });
      touched.set(code, entry.touched ?? Date.now());
    }
  } catch {
    /* no saved rooms yet */
  }
  let saveTimer: NodeJS.Timeout | null = null;
  const saveNow = () => {
    saveTimer = null;
    try {
      const out: Record<string, { state: RoomState; touched: number }> = {};
      for (const [code, room] of rooms) {
        const at = touched.get(code) ?? Date.now();
        if (Date.now() - at > ROOM_TTL_MS) continue;
        out[code] = { state: room.state, touched: at };
      }
      fs.mkdirSync(path.dirname(storeFile), { recursive: true });
      fs.writeFileSync(storeFile + ".tmp", JSON.stringify(out));
      fs.renameSync(storeFile + ".tmp", storeFile);
    } catch {
      /* disk trouble should never break the game */
    }
  };
  const scheduleSave = () => {
    if (!saveTimer) saveTimer = setTimeout(saveNow, 250);
  };
  const saveSync = () => {
    if (saveTimer) clearTimeout(saveTimer);
    saveNow();
  };
  process.on("SIGTERM", () => { saveSync(); process.exit(0); });
  process.on("SIGINT", () => { saveSync(); process.exit(0); });
  process.on("exit", saveSync);
  server.on("upgrade", (req: IncomingMessage, socket: Socket, head: Buffer) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    const match = url.pathname.match(/^\/api\/room\/([A-Za-z0-9]+)$/);
    if (!match) return;
    wss.handleUpgrade(req, socket, head, (ws) => {
      const code = match[1]!.toUpperCase();
      let room = rooms.get(code);
      if (!room) {
        room = { state: emptyRoom(), sockets: new Set() };
        rooms.set(code, room);
      }
      const current = room;
      current.sockets.add(ws);
      touched.set(code, Date.now());
      // Keep idle connections (phones on the lobby screen) from being dropped by proxies.
      const ping = setInterval(() => {
        if (ws.readyState === ws.OPEN) ws.ping();
      }, 25000);
      scheduleSave();
      const sendOne = (target: WebSocket, event: unknown) => {
        if (target.readyState === target.OPEN) target.send(JSON.stringify(event));
      };
      const sendAll = (event: unknown) => {
        for (const sock of current.sockets) sendOne(sock, event);
      };
      sendOne(ws, snapshotOf(current.state));
      ws.on("message", (data) => {
        let msg: ClientMsg;
        try {
          msg = JSON.parse(String(data)) as ClientMsg;
        } catch {
          return;
        }
        const result = reduce(current.state, msg);
        current.state = result.state;
        touched.set(code, Date.now());
        scheduleSave();
        for (const event of result.events) {
          if (event.type === "snapshot" || event.type === "error") sendOne(ws, event);
          else sendAll(event);
        }
      });
      // A dropped TV or phone socket only leaves the broadcast list. The room and its
      // game state stay exactly as they were so everyone can reconnect to the same game.
      ws.on("close", () => {
        clearInterval(ping);
        current.sockets.delete(ws);
      });
    });
  });
}
