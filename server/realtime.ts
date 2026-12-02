import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';

export type RealtimeEventType =
  | 'connected'
  | 'submission:created'
  | 'submission:updated'
  | 'submissions:cleared'
  | 'account_request:created'
  | 'account_request:updated'
  | 'user:updated'
  | 'team:updated'
  | 'window:updated'
  | 'settings:updated'
  | 'reconciliation:updated'
  | 'notification:updated';

export interface RealtimeEvent {
  type: RealtimeEventType;
  payload?: unknown;
  timestamp: string;
}

let wss: WebSocketServer | null = null;
const aliveClients = new WeakMap<WebSocket, boolean>();

export function initRealtimeServer(httpServer: http.Server): WebSocketServer {
  if (wss) return wss;

  wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (request, socket, head) => {
    const requestPath = (request.url || '').split('?')[0];
    if (requestPath !== '/ws') {
      return;
    }

    wss!.handleUpgrade(request, socket, head, (ws) => {
      wss!.emit('connection', ws, request);
    });
  });

  wss.on('connection', (ws) => {
    aliveClients.set(ws, true);

    ws.on('pong', () => {
      aliveClients.set(ws, true);
    });

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg?.type === 'ping') {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'pong', timestamp: new Date().toISOString() }));
          }
        }
      } catch {
        // Ignore malformed client frames
      }
    });

    if (ws.readyState === WebSocket.OPEN) {
      const welcome: RealtimeEvent = {
        type: 'connected',
        timestamp: new Date().toISOString(),
      };
      ws.send(JSON.stringify(welcome));
    }
  });

  // Periodic keep-alive ping so idle proxies / load balancers keep the WS open
  const heartbeat = setInterval(() => {
    if (!wss) return;
    wss.clients.forEach((ws) => {
      if (aliveClients.get(ws) === false) {
        ws.terminate();
        return;
      }
      aliveClients.set(ws, false);
      if (ws.readyState === WebSocket.OPEN) {
        ws.ping();
      }
    });
  }, 25000);

  wss.on('close', () => {
    clearInterval(heartbeat);
  });

  return wss;
}

export function broadcastEvent(type: RealtimeEventType, payload?: unknown) {
  if (!wss) return;

  const message = JSON.stringify({
    type,
    payload,
    timestamp: new Date().toISOString(),
  } satisfies RealtimeEvent);

  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}
