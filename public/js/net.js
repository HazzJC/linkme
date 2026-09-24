// Serverless multiplayer over WebRTC (PeerJS).
// The host's browser is the authoritative game server. PeerJS's free public
// broker is only used for the initial handshake; game traffic is peer-to-peer.

const PREFIX = 'linkme-v1-';
const HEARTBEAT_MS = 3000;
const DEAD_MS = 12000;

export function newRoomCode() {
  return 'LINK-' + String(100 + Math.floor(Math.random() * 900));
}

// Accepts "LINK-492", "link492", "492" …
export function normalizeCode(input) {
  let s = String(input || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (/^\d{3,4}$/.test(s)) s = 'LINK' + s;
  const m = s.match(/^LINK(\d{3,4})$/);
  return m ? 'LINK-' + m[1] : null;
}

function peerId(code) {
  return PREFIX + code.toLowerCase();
}

function peerLib() {
  return new Promise((resolve, reject) => {
    if (window.Peer) return resolve(window.Peer);
    let n = 0;
    const iv = setInterval(() => {
      if (window.Peer) { clearInterval(iv); resolve(window.Peer); }
      else if (++n > 100) { clearInterval(iv); reject(new Error('PeerJS failed to load — check your connection.')); }
    }, 100);
  });
}

/* ------------------------------------------------------------------ Host */

export class HostNet {
  constructor({ onMessage, onLeave, onStatus }) {
    this.onMessage = onMessage;
    this.onLeave = onLeave;
    this.onStatus = onStatus || (() => {});
    this.conns = new Map(); // connectionId -> { conn, pid, lastSeen, replaced }
    this.destroyed = false;
  }

  async start(code) {
    const Peer = await peerLib();
    return new Promise((resolve, reject) => {
      const peer = new Peer(peerId(code), { debug: 1 });
      let opened = false;
      peer.on('open', () => {
        opened = true;
        this.peer = peer;
        this.code = code;
        this.onStatus('online');
        this._beat = setInterval(() => this._heartbeat(), HEARTBEAT_MS);
        resolve(code);
      });
      peer.on('connection', (conn) => this._accept(conn));
      peer.on('disconnected', () => {
        // Lost the signalling server (existing games keep working). Reconnect so new players can join.
        if (this.destroyed) return;
        this.onStatus('signal-lost');
        setTimeout(() => { if (!this.destroyed && !peer.destroyed) { try { peer.reconnect(); } catch { /* ignore */ } } }, 1500);
      });
      peer.on('error', (err) => {
        if (!opened) { try { peer.destroy(); } catch { /* ignore */ } reject(err); return; }
        console.warn('[host] peer error', err.type, err);
      });
    });
  }

  _accept(conn) {
    conn.on('open', () => {
      this.conns.set(conn.connectionId, { conn, pid: null, lastSeen: Date.now() });
    });
    conn.on('data', (data) => {
      const rec = this.conns.get(conn.connectionId);
      if (!rec || !data || typeof data !== 'object') return;
      rec.lastSeen = Date.now();
      if (data.t === 'hb') return;
      this.onMessage(rec, data);
    });
    const gone = () => {
      const rec = this.conns.get(conn.connectionId);
      if (!rec) return;
      this.conns.delete(conn.connectionId);
      if (rec.pid && !rec.replaced) this.onLeave(rec.pid);
    };
    conn.on('close', gone);
    conn.on('error', gone);
  }

  // Associate a connection with a player id, dropping any stale connection for that player.
  bind(rec, pid) {
    for (const other of this.conns.values()) {
      if (other !== rec && other.pid === pid) {
        other.replaced = true;
        try { other.conn.close(); } catch { /* ignore */ }
      }
    }
    rec.pid = pid;
  }

  _heartbeat() {
    const now = Date.now();
    for (const rec of this.conns.values()) {
      if (now - rec.lastSeen > DEAD_MS) {
        try { rec.conn.close(); } catch { /* ignore */ }
        this.conns.delete(rec.conn.connectionId);
        if (rec.pid && !rec.replaced) this.onLeave(rec.pid);
        continue;
      }
      this._send(rec, { t: 'hb', now });
    }
  }

  _send(rec, msg) {
    try { if (rec.conn.open) rec.conn.send(msg); } catch (e) { console.warn('[host] send failed', e); }
  }

  sendTo(rec, msg) { this._send(rec, msg); }

  sendPid(pid, msg) {
    for (const rec of this.conns.values()) if (rec.pid === pid) this._send(rec, msg);
  }

  broadcast(msg) {
    for (const rec of this.conns.values()) if (rec.pid) this._send(rec, msg);
  }

  kick(pid, msg) {
    for (const rec of this.conns.values()) {
      if (rec.pid === pid) {
        this._send(rec, msg);
        rec.replaced = true;
        setTimeout(() => { try { rec.conn.close(); } catch { /* ignore */ } }, 300);
      }
    }
  }

  destroy() {
    this.destroyed = true;
    clearInterval(this._beat);
    for (const rec of this.conns.values()) { try { rec.conn.close(); } catch { /* ignore */ } }
    this.conns.clear();
    try { this.peer?.destroy(); } catch { /* ignore */ }
  }
}

/* ---------------------------------------------------------------- Client */

export class ClientNet {
  constructor({ onOpen, onMessage, onStatus, onFail }) {
    this.onOpen = onOpen;
    this.onMessage = onMessage;
    this.onStatus = onStatus || (() => {});
    this.onFail = onFail || (() => {});
    this.conn = null;
    this.everConnected = false;
    this.misses = 0;
    this.destroyed = false;
  }

  async connect(code) {
    this.code = code;
    const Peer = await peerLib();
    if (this.destroyed) return;
    this.peer = new Peer({ debug: 1 });
    this.peer.on('open', () => this._dial());
    this.peer.on('disconnected', () => {
      if (this.destroyed) return;
      setTimeout(() => { if (!this.destroyed && !this.peer.destroyed) { try { this.peer.reconnect(); } catch { /* ignore */ } } }, 1500);
    });
    this.peer.on('error', (err) => {
      if (this.destroyed) return;
      if (err.type === 'peer-unavailable') {
        this._miss();
      } else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) {
        this.onStatus('reconnecting');
        this._retry(3000);
      } else {
        console.warn('[client] peer error', err.type, err);
      }
    });
    this._beat = setInterval(() => this._heartbeat(), HEARTBEAT_MS);
  }

  _miss() {
    this.misses++;
    // Before we've ever connected, give up quickly (bad code). Afterwards, the host may be refreshing.
    const limit = this.everConnected ? 30 : 5;
    if (this.misses >= limit) {
      this.onFail(this.everConnected ? 'host-gone' : 'not-found');
      return;
    }
    this.onStatus('reconnecting');
    this._retry(this.everConnected ? 2000 : 1200);
  }

  _retry(ms) {
    clearTimeout(this._retryT);
    this._retryT = setTimeout(() => this._dial(), ms);
  }

  _dial() {
    if (this.destroyed || !this.peer || this.peer.destroyed) return;
    if (this.peer.disconnected) { try { this.peer.reconnect(); } catch { /* ignore */ } this._retry(1500); return; }
    if (this.conn && this.conn.open) return;
    const conn = this.peer.connect(peerId(this.code), { reliable: true, serialization: 'json' });
    const openTimer = setTimeout(() => {
      if (!conn.open) { try { conn.close(); } catch { /* ignore */ } this._miss(); }
    }, 10000);
    conn.on('open', () => {
      clearTimeout(openTimer);
      this.conn = conn;
      this.everConnected = true;
      this.misses = 0;
      this.lastHeard = Date.now();
      this.onStatus('online');
      this.onOpen();
    });
    conn.on('data', (data) => {
      this.lastHeard = Date.now();
      if (!data || typeof data !== 'object' || data.t === 'hb') return;
      this.onMessage(data);
    });
    conn.on('close', () => {
      clearTimeout(openTimer);
      if (this.conn === conn) {
        this.conn = null;
        if (!this.destroyed) { this.onStatus('reconnecting'); this._retry(1000); }
      }
    });
    conn.on('error', (e) => console.warn('[client] conn error', e));
  }

  _heartbeat() {
    if (!this.conn) return;
    if (Date.now() - this.lastHeard > DEAD_MS) {
      const c = this.conn;
      this.conn = null;
      try { c.close(); } catch { /* ignore */ }
      this.onStatus('reconnecting');
      this._retry(200);
      return;
    }
    this.send({ t: 'hb' });
  }

  send(msg) {
    try { if (this.conn && this.conn.open) { this.conn.send(msg); return true; } } catch (e) { console.warn(e); }
    return false;
  }

  destroy() {
    this.destroyed = true;
    clearInterval(this._beat);
    clearTimeout(this._retryT);
    try { this.conn?.close(); } catch { /* ignore */ }
    try { this.peer?.destroy(); } catch { /* ignore */ }
  }
}
