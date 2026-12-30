/**
 * KMLS New Year Gachapon — Isolated REST API Client & Dual-Screen Stage Sync
 * Supports root '/' and reverse-proxy '/ranking' automatically.
 * Syncs Control Screen <-> Projector Stage Screen via BroadcastChannel + Isolated SSE.
 */

const GachaponAPI = {
  baseUrl: (function () {
    if (typeof window === 'undefined') return '';
    return window.location.pathname
      .replace(/\/gachapon\.html$/i, '')
      .replace(/\/gachapon\/?$/i, '')
      .replace(/\/+$/, '');
  })(),

  stageEventSource: null,
  channel: null,

  getPin() {
    return '';
  },

  setPin() {},

  _headers() {
    return { 'Content-Type': 'application/json' };
  },

  async _request(path, options = {}) {
    const res = await fetch(`${this.baseUrl}${path}`, {
      cache: 'no-store',
      ...options
    });
    let payload = null;
    try {
      payload = await res.json();
    } catch (e) {
      payload = { status: 'error', message: `HTTP ${res.status}` };
    }
    if (!res.ok) {
      const err = new Error(payload?.message || `HTTP Error ${res.status}`);
      err.status = res.status;
      err.payload = payload;
      throw err;
    }
    return payload;
  },

  async getState() {
    return await this._request('/api/gachapon/state', {
      method: 'GET',
      headers: this._headers()
    });
  },

  async verifyPin(pin) {
    return await this._request('/api/gachapon/auth/verify', {
      method: 'POST',
      headers: this._headers(pin),
      body: JSON.stringify({ pin })
    });
  },

  async draw(params) {
    return await this._request('/api/gachapon/draw', {
      method: 'POST',
      headers: this._headers(),
      body: JSON.stringify(params)
    });
  },

  async undoDraw(drawId = null, action = 'undo') {
    return await this._request('/api/gachapon/draw/undo', {
      method: 'POST',
      headers: this._headers(),
      body: JSON.stringify({ draw_id: drawId, action })
    });
  },

  async saveGift(giftObj) {
    return await this._request('/api/gachapon/gifts/save', {
      method: 'POST',
      headers: this._headers(),
      body: JSON.stringify(giftObj)
    });
  },

  async deleteGift(id) {
    return await this._request('/api/gachapon/gifts/delete', {
      method: 'POST',
      headers: this._headers(),
      body: JSON.stringify({ id })
    });
  },

  async updateParticipants(payload) {
    return await this._request('/api/gachapon/participants/source', {
      method: 'POST',
      headers: this._headers(),
      body: JSON.stringify(payload)
    });
  },

  async resetEvent(restoreDefaults = false, restoreStock = true) {
    return await this._request('/api/gachapon/reset', {
      method: 'POST',
      headers: this._headers(),
      body: JSON.stringify({ restore_defaults: restoreDefaults, restore_stock: restoreStock })
    });
  },

  async saveTheme(machineStyle, capsuleStyle) {
    return await this._request('/api/gachapon/theme', {
      method: 'POST',
      headers: this._headers(),
      body: JSON.stringify({ machine_style: machineStyle, capsule_style: capsuleStyle })
    });
  },

  async sendStageCommand(command, extra = {}) {
    return await this._request('/api/gachapon/stage/command', {
      method: 'POST',
      headers: this._headers(),
      body: JSON.stringify({ command, ...extra })
    });
  },

  // Same-PC Instant Sync (BroadcastChannel)
  initBroadcastChannel(onMessage) {
    if (typeof BroadcastChannel === 'undefined') return;
    try {
      if (!this.channel) {
        this.channel = new BroadcastChannel('kmls_gachapon_stage_sync');
      }
      this.channel.onmessage = (ev) => {
        if (ev && ev.data && typeof onMessage === 'function') {
          onMessage(ev.data);
        }
      };
    } catch (e) {}
  },

  postLocalSync(payload) {
    try {
      if (!this.channel && typeof BroadcastChannel !== 'undefined') {
        this.channel = new BroadcastChannel('kmls_gachapon_stage_sync');
      }
      if (this.channel) {
        this.channel.postMessage(payload);
      }
    } catch (e) {}
  },

  // Cross-Device Real-Time SSE Sync for Dual-Screen Projectors (PDPA-Safe Public Stream)
  connectStageStream(onEvent) {
    if (typeof window === 'undefined' || !window.EventSource) return;
    if (this.stageEventSource) {
      this.stageEventSource.close();
      this.stageEventSource = null;
    }
    try {
      const es = new EventSource(`${this.baseUrl}/api/gachapon/stream`);
      this.stageEventSource = es;
      es.onmessage = (ev) => {
        try {
          const parsed = JSON.parse(ev.data);
          if (parsed && typeof onEvent === 'function') {
            onEvent(parsed);
          }
        } catch (e) {}
      };
      es.onerror = () => {
        // EventSource auto-reconnects; fallback if closed
        if (es.readyState === EventSource.CLOSED) {
          setTimeout(() => this.connectStageStream(onEvent), 4000);
        }
      };
    } catch (e) {}
  }
};
