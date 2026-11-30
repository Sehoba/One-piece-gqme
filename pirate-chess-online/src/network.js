import Peer from 'peerjs';
import { peerRoomId } from './protocol.js';

// Signaling: öffentlicher PeerServer (0.peerjs.com). Die Spielzüge gehen über WebRTC DataChannels.
export class RoomConnection {
  constructor({ onStatus, onMessage, onError }) {
    this.onStatus = onStatus;
    this.onMessage = onMessage;
    this.onError = onError;
    this.peer = null;
    this.conn = null;
    this.role = '';
    this.alive = true;
  }

  async host(code) {
    this.role = 'host';
    this.onStatus('connecting');
    const peer = new Peer(peerRoomId(code), { debug: 0 });
    this.peer = peer;
    peer.on('open', () => this.alive && this.onStatus('waiting'));
    peer.on('connection', (conn) => {
      if (!this.alive || (this.conn && this.conn.open)) {
        conn.on('open', () => { conn.send({ type: 'BUSY' }); setTimeout(() => conn.close(), 100); });
        return;
      }
      this.attach(conn);
    });
    this.handlePeerErrors(peer);
  }

  async join(code) {
    this.role = 'guest';
    this.onStatus('connecting');
    const peer = new Peer(undefined, { debug: 0 });
    this.peer = peer;
    peer.on('open', () => {
      if (!this.alive) return;
      this.attach(peer.connect(peerRoomId(code), { reliable: true, serialization: 'json' }));
    });
    this.handlePeerErrors(peer);
  }

  handlePeerErrors(peer) {
    peer.on('error', (err) => {
      if (!this.alive) return;
      const message = err?.type === 'unavailable-id' ? 'Dieser Raumcode ist bereits vergeben.' :
        err?.type === 'peer-unavailable' ? 'Kein Gastgeber mit diesem Raumcode erreichbar.' :
        err?.type === 'network' ? 'Internetverbindung unterbrochen.' :
        'Verbindung fehlgeschlagen: ' + (err?.type || 'Netzwerkfehler');
      this.onError(message);
    });
    peer.on('disconnected', () => this.alive && this.onStatus('signaling-lost'));
  }

  attach(conn) {
    this.conn = conn;
    conn.on('open', () => {
      if (this.alive) this.onStatus('connected');
    });
    conn.on('data', (payload) => {
      if (this.alive && payload && typeof payload === 'object' && !Array.isArray(payload)) {
        this.onMessage(payload);
      }
    });
    conn.on('close', () => {
      if (!this.alive) return;
      if (this.conn === conn) this.conn = null;
      this.onStatus(this.role === 'host' ? 'waiting' : 'disconnected');
    });
    conn.on('error', () => this.alive && this.onError('Direkte Verbindung fehlgeschlagen.'));
  }

  send(payload) {
    if (!this.conn?.open) return false;
    try { this.conn.send(payload); return true; } catch { return false; }
  }

  close() {
    this.alive = false;
    try { this.conn?.close(); } catch { /* bereits geschlossen */ }
    try { this.peer?.destroy(); } catch { /* bereits beendet */ }
    this.conn = null;
    this.peer = null;
  }
}
