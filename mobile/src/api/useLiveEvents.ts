import { useEffect, useRef } from "react";

export interface LiveEvent {
  type: string;
  [key: string]: unknown;
}

/**
 * Subscribes to the orchestrator's WebSocket stream so the app can react to
 * task/agent updates in real time (e.g. "task completed") without polling.
 * Reconnects automatically if the server restarts or the connection drops.
 */
export function useLiveEvents(serverUrl: string, onEvent: (event: LiveEvent) => void): void {
  const handlerRef = useRef(onEvent);
  handlerRef.current = onEvent;

  useEffect(() => {
    let socket: WebSocket | null = null;
    let closedByCleanup = false;
    let retryTimeout: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      const wsUrl = serverUrl.replace(/^http/, "ws") + "/ws";
      socket = new WebSocket(wsUrl);

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          handlerRef.current(payload);
        } catch {
          // ignore malformed frames
        }
      };

      socket.onclose = () => {
        if (!closedByCleanup) {
          retryTimeout = setTimeout(connect, 3000);
        }
      };

      socket.onerror = () => {
        socket?.close();
      };
    };

    connect();

    return () => {
      closedByCleanup = true;
      if (retryTimeout) clearTimeout(retryTimeout);
      socket?.close();
    };
  }, [serverUrl]);
}
