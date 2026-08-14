import type { Server as HttpServer } from "node:http";
import { WebSocket, WebSocketServer } from "ws";

let wss: WebSocketServer | null = null;

export function attachWebSocketServer(server: HttpServer): WebSocketServer {
  wss = new WebSocketServer({ server, path: "/ws" });
  wss.on("connection", (socket) => {
    socket.send(JSON.stringify({ type: "connected" }));
  });
  return wss;
}

/** Push a real-time event to every connected mobile client (chat updates, task/agent status changes). */
export function broadcast(payload: unknown): void {
  if (!wss) return;
  const message = JSON.stringify(payload);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  }
}
