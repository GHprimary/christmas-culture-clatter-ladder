import { useCallback, useEffect, useRef, useState } from "react";
import { emptyPlay, type PlayState } from "../../shared/movieRound";
import { initialShow, type ShowState } from "../../shared/scenes";
import type { ClientMsg, Player, ServerMsg } from "../../shared/room";

export function useRoom(code: string | null, role: "tv" | "player") {
  const [players, setPlayers] = useState<Player[]>([]);
  const [show, setShow] = useState<ShowState>(initialShow);
  const [hostId, setHostId] = useState<string | null>(null);
  const [advancedAt, setAdvancedAt] = useState(0);
  const [play, setPlay] = useState<PlayState>(emptyPlay);
  const [status, setStatus] = useState<"idle" | "open" | "closed">("idle");
  const [entrances, setEntrances] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const queue = useRef<string[]>([]);
  const roleRef = useRef(role);
  roleRef.current = role;

  const send = useCallback((msg: ClientMsg) => {
    const data = JSON.stringify(msg);
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(data);
    else queue.current.push(data);
  }, []);

  useEffect(() => {
    if (!code) return;
    let stopped = false;
    let retry = 0;
    const connect = () => {
      if (stopped) return;
      const proto = location.protocol === "https:" ? "wss" : "ws";
      const ws = new WebSocket(`${proto}://${location.host}/api/room/${encodeURIComponent(code)}`);
      wsRef.current = ws;
      ws.onopen = () => {
        setStatus("open");
        setError(null);
        if (roleRef.current === "tv") ws.send(JSON.stringify({ type: "host" }));
        const pending = queue.current.splice(0);
        for (const msg of pending) ws.send(msg);
      };
      ws.onclose = () => {
        setStatus("closed");
        if (!stopped) retry = window.setTimeout(connect, 1200);
      };
      ws.onerror = () => undefined;
      ws.onmessage = (ev) => {
        let msg: ServerMsg;
        try {
          msg = JSON.parse(String(ev.data)) as ServerMsg;
        } catch {
          return;
        }
        if (msg.type === "snapshot") {
          setPlayers([...msg.players].sort((a, b) => a.joinedAt - b.joinedAt));
          setShow(msg.show);
          setHostId(msg.hostId);
          setAdvancedAt(msg.advancedAt);
          setPlay(msg.play);
        } else if (msg.type === "joined") {
          setPlayers((ps) =>
            [...ps.filter((p) => p.id !== msg.player.id), msg.player].sort((a, b) => a.joinedAt - b.joinedAt),
          );
          setHostId(msg.hostId);
          setEntrances((ids) => (ids.includes(msg.player.id) ? ids : [...ids, msg.player.id]));
        } else if (msg.type === "scene" || msg.type === "play") {
          setShow(msg.show);
          setPlay(msg.play);
          if (msg.type === "scene") setAdvancedAt(msg.advancedAt);
        } else if (msg.type === "updated") {
          setPlayers((ps) => ps.map((p) => (p.id === msg.player.id ? msg.player : p)));
        } else if (msg.type === "left") {
          setPlayers((ps) => ps.filter((p) => p.id !== msg.id));
        } else if (msg.type === "error") {
          setError(msg.message);
        }
      };
    };
    connect();
    // Phones sleep and mobile networks drop: reconnect immediately when the page
    // comes back to the foreground or the network returns, instead of waiting.
    const wake = () => {
      const ws = wsRef.current;
      if (stopped || document.visibilityState === "hidden") return;
      if (!ws || ws.readyState === WebSocket.CLOSED || ws.readyState === WebSocket.CLOSING) {
        window.clearTimeout(retry);
        connect();
      }
    };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    window.addEventListener("pageshow", wake);
    return () => {
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
      window.removeEventListener("pageshow", wake);
      stopped = true;
      window.clearTimeout(retry);
      wsRef.current?.close();
    };
  }, [code]);

  return { players, show, hostId, advancedAt, play, status, entrances, error, send };
}
