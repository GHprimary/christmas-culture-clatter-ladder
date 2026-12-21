import { emptyRoom, reduce, snapshotOf, type ClientMsg, type RoomState } from "../shared/room";

interface Env {
  ROOMS: DurableObjectNamespace;
  ASSETS: Fetcher;
}

export class GameRoom {
  constructor(private state: DurableObjectState) {}

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected WebSocket", { status: 426 });
    }
    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    this.state.acceptWebSocket(server);
    const room = (await this.state.storage.get<RoomState>("room")) ?? emptyRoom();
    server.send(JSON.stringify(snapshotOf(room)));
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    let msg: ClientMsg;
    try {
      const text = typeof message === "string" ? message : new TextDecoder().decode(message);
      msg = JSON.parse(text) as ClientMsg;
    } catch {
      return;
    }
    const room = (await this.state.storage.get<RoomState>("room")) ?? emptyRoom();
    const result = reduce(room, msg);
    await this.state.storage.put("room", result.state);
    for (const event of result.events) {
      const payload = JSON.stringify(event);
      if (event.type === "snapshot" || event.type === "error") {
        ws.send(payload);
      } else {
        for (const sock of this.state.getWebSockets()) {
          try {
            sock.send(payload);
          } catch {
            /* socket already closing */
          }
        }
      }
    }
  }

  async webSocketClose(): Promise<void> {}
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const match = url.pathname.match(/^\/api\/room\/([A-Za-z0-9]+)$/);
    if (match) {
      const id = env.ROOMS.idFromName(match[1]!.toUpperCase());
      return env.ROOMS.get(id).fetch(request);
    }
    if (url.pathname === "/api/lan") return Response.json({ origin: null });
    return env.ASSETS.fetch(request);
  },
};
