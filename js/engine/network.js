// WebSocket Çok Oyunculu İstemci (otomatik yeniden bağlanma + çevrimdışı uyumlu)
export class NetworkClient {
  constructor() {
    this.ws = null;
    this.connected = false;
    this.selfId = null;
    this.listeners = new Map();
    this.reconnectTimer = null;
  }

  on(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(fn);
  }

  emit(type, data) {
    const arr = this.listeners.get(type);
    if (arr) for (const fn of arr) fn(data);
  }

  connect() {
    if (this.ws && (this.ws.readyState === 0 || this.ws.readyState === 1)) return;
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    const host = location.hostname || 'localhost';
    const url = `${proto}://${host}:8081`;
    try {
      this.ws = new WebSocket(url);
    } catch (e) {
      this.connected = false;
      this.emit('status', { connected: false });
      return;
    }

    this.ws.onopen = () => {
      this.connected = true;
      this.emit('status', { connected: true });
    };

    this.ws.onmessage = ev => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      if (msg.t === 'wp') {
        const expanded = { type: 'world_pos', id: msg.id };
        if (msg.x !== undefined) expanded.x = msg.x;
        if (msg.y !== undefined) expanded.y = msg.y;
        if (msg.z !== undefined) expanded.z = msg.z;
        if (msg.r !== undefined) expanded.rotY = msg.r;
        if (msg.a !== undefined) expanded.anim = msg.a;
        this.emit('world_pos', expanded);
        return;
      }
      if (msg.type === 'welcome') this.selfId = msg.id;
      this.emit(msg.type, msg);
    };

    this.ws.onclose = () => {
      this.connected = false;
      this.emit('status', { connected: false });
      if (!this.reconnectTimer) {
        this.reconnectTimer = setTimeout(() => {
          this.reconnectTimer = null;
          this.connect();
        }, 5000);
      }
    };

    this.ws.onerror = () => {
      this.connected = false;
      this.emit('status', { connected: false });
    };
  }

  send(obj) {
    if (this.ws && this.ws.readyState === 1) {
      this.ws.send(JSON.stringify(obj));
      return true;
    }
    return false;
  }
}
