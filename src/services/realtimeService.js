import { MONGO_CONFIG } from './mongoClient';

const STORAGE_TOKEN_KEY = 'sportmaker_token';

class RealtimeService {
  constructor() {
    this.eventSource = null;
    this.activeUserId = null;
    this.listeners = new Set();
    this.pollTimer = null;
    this.reconnectTimer = null;
    this.lastSyncIso = new Date().toISOString();
    this.serverlessMode = false;
    this.boundVisibilityHandler = this.handleVisibilityChange.bind(this);
  }

  emitLocal(event, payload) {
    this.listeners.forEach((cb) => {
      try {
        cb({ event, payload });
      } catch {
        // ignora erro isolado de listener
      }
    });
  }

  subscribe(callback) {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  connect(userId) {
    if (typeof window === 'undefined' || !userId) return;
    const normalizedId = String(userId);

    if (this.activeUserId === normalizedId && (this.eventSource || this.pollTimer)) {
      return;
    }

    this.disconnect();
    this.activeUserId = normalizedId;
    this.lastSyncIso = new Date().toISOString();

    document.addEventListener('visibilitychange', this.boundVisibilityHandler);

    if (this.serverlessMode) {
      this.startFallbackPolling();
    } else {
      this.openEventStream();
    }
  }

  openEventStream() {
    if (!this.activeUserId || typeof window.EventSource === 'undefined') {
      this.startFallbackPolling();
      return;
    }

    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }

    const token = localStorage.getItem(STORAGE_TOKEN_KEY) || '';
    const streamUrl = `${MONGO_CONFIG.restApiUrl}/realtime/stream${
      token ? `?token=${encodeURIComponent(token)}` : ''
    }`;

    try {
      const es = new EventSource(streamUrl, { withCredentials: true });
      this.eventSource = es;

      es.onmessage = (evt) => {
        if (!evt?.data) return;
        try {
          const parsed = JSON.parse(evt.data);
          if (parsed.event === 'connected' && parsed.payload?.mode === 'serverless') {
            this.serverlessMode = true;
            es.close();
            this.eventSource = null;
            this.startFallbackPolling();
            return;
          }
          if (parsed.serverTime) {
            this.lastSyncIso = parsed.serverTime;
          }
          if (parsed.event) {
            this.emitLocal(parsed.event, parsed.payload);
          }
        } catch {
          // ignora heartbeat/comentário
        }
      };

      es.onerror = () => {
        if (this.eventSource) {
          this.eventSource.close();
          this.eventSource = null;
        }
        if (!this.activeUserId) return;
        if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
        this.reconnectTimer = setTimeout(() => {
          if (this.activeUserId && !document.hidden) {
            this.syncDeltaOnce();
            if (!this.serverlessMode) {
              this.openEventStream();
            }
          }
        }, 5000);
      };
    } catch {
      this.startFallbackPolling();
    }
  }

  async syncDeltaOnce() {
    if (!this.activeUserId || document.hidden) return;
    const token = localStorage.getItem(STORAGE_TOKEN_KEY) || '';
    try {
      const url = `${MONGO_CONFIG.restApiUrl}/realtime/poll?since=${encodeURIComponent(
        this.lastSyncIso
      )}`;
      const res = await fetch(url, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) return;
      const data = await res.json().catch(() => null);
      if (!data) return;
      if (data.serverTime) {
        this.lastSyncIso = data.serverTime;
      }
      if (data.changed && Array.isArray(data.notifications)) {
        data.notifications.forEach((n) => {
          this.emitLocal('notification', n);
        });
      }
    } catch {
      // silencioso
    }
  }

  startFallbackPolling() {
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = setInterval(() => {
      if (!document.hidden && this.activeUserId) {
        this.syncDeltaOnce();
      }
    }, 18000);
  }

  handleVisibilityChange() {
    if (!document.hidden && this.activeUserId) {
      this.syncDeltaOnce();
      if (!this.serverlessMode && !this.eventSource) {
        this.openEventStream();
      }
    }
  }

  disconnect() {
    document.removeEventListener('visibilitychange', this.boundVisibilityHandler);
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    this.activeUserId = null;
  }
}

export const realtimeService = new RealtimeService();
