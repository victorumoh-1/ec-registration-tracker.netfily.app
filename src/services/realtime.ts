import { useEffect, useRef } from 'react';

export type RealtimeEventType =
  | 'connected'
  | 'sync:reconnected'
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
  payload?: any;
  timestamp: string;
}

type Listener = (event: RealtimeEvent) => void;

class RealtimeClient {
  private ws: WebSocket | null = null;
  private listeners = new Set<Listener>();
  private reconnectTimer: number | null = null;
  private pingTimer: number | null = null;
  private retryAttempt = 0;
  private hasConnectedOnce = false;
  private visibilityBound = false;

  public connect() {
    if (typeof window === 'undefined') return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    if (!this.visibilityBound) {
      this.visibilityBound = true;
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
            this.connect();
          } else {
            this.dispatch({
              type: 'sync:reconnected',
              timestamp: new Date().toISOString(),
            });
          }
        }
      });
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    try {
      const socket = new WebSocket(wsUrl);
      this.ws = socket;

      socket.onopen = () => {
        const isReconnect = this.hasConnectedOnce;
        this.hasConnectedOnce = true;
        this.retryAttempt = 0;

        if (this.pingTimer) window.clearInterval(this.pingTimer);
        this.pingTimer = window.setInterval(() => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type: 'ping' }));
          }
        }, 20000);

        if (isReconnect) {
          this.dispatch({
            type: 'sync:reconnected',
            timestamp: new Date().toISOString(),
          });
        }
      };

      socket.onmessage = (msg) => {
        try {
          const parsed = JSON.parse(msg.data) as RealtimeEvent;
          if (parsed && parsed.type && parsed.type !== 'connected' && (parsed.type as string) !== 'pong') {
            this.dispatch(parsed);
          }
        } catch {
          // Ignore malformed messages
        }
      };

      socket.onclose = () => {
        if (this.pingTimer) {
          window.clearInterval(this.pingTimer);
          this.pingTimer = null;
        }
        this.ws = null;
        this.scheduleReconnect();
      };

      socket.onerror = () => {
        // Socket close handler will handle exponential backoff reconnect
      };
    } catch {
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect() {
    if (this.reconnectTimer !== null) return;
    const delay = Math.min(1000 * Math.pow(2, this.retryAttempt), 10000);
    this.retryAttempt += 1;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  private dispatch(event: RealtimeEvent) {
    this.listeners.forEach((fn) => {
      try {
        fn(event);
      } catch (err) {
        console.error('Realtime listener error:', err);
      }
    });
  }

  public subscribe(listener: Listener): () => void {
    this.connect();
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

export const realtimeClient = new RealtimeClient();

export function useRealtimeSubscription(
  eventTypes: RealtimeEventType[],
  onEvent: (event: RealtimeEvent) => void
) {
  const callbackRef = useRef(onEvent);
  callbackRef.current = onEvent;
  const typesKey = eventTypes.join('|');

  useEffect(() => {
    const allowed = new Set<RealtimeEventType>(eventTypes);
    return realtimeClient.subscribe((event) => {
      if (allowed.has(event.type)) {
        callbackRef.current(event);
      }
    });
  }, [typesKey]);
}
