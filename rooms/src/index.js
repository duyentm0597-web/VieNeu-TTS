// Máy chủ phòng Lô Tô Hard-Teached (Cloudflare Worker + Durable Object, gói Free).
// Mỗi mã phòng là một Durable Object. Chủ phòng gửi trạng thái ván chơi, máy chủ chuyển cho mọi người trong phòng.
const GRACE_MS = 90 * 1000; // chủ phòng mất mạng tạm thời: giữ phòng 90 giây
const J = o => JSON.stringify(o);
function att(ws) { try { return ws.deserializeAttachment() || {}; } catch (e) { return {}; } }

export class Room {
  constructor(state, env) { this.state = state; this.env = env; }

  async fetch(req) {
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
    const u = new URL(req.url);
    const role = u.searchParams.get('role') === 'host' ? 'host' : 'g';
    const id = (u.searchParams.get('id') || '').replace(/[^\w-]/g, '').slice(0, 64);
    const pair = new WebSocketPair(); const client = pair[0], ws = pair[1];
    if (!id) { this.state.acceptWebSocket(ws, ['x']); ws.serializeAttachment({ role: 'x' }); ws.send(J({ k: 'err', code: 'bad-id' })); ws.close(4400, 'bad id'); return new Response(null, { status: 101, webSocket: client }); }
    const hosts = this.state.getWebSockets('host');
    if (role === 'host') {
      const other = hosts.filter(h => att(h).id !== id);
      if (other.length) { this.state.acceptWebSocket(ws, ['x']); ws.serializeAttachment({ role: 'x' }); ws.send(J({ k: 'err', code: 'unavailable-id' })); ws.close(4001, 'taken'); return new Response(null, { status: 101, webSocket: client }); }
      for (const h of hosts) { try { h.serializeAttachment({ role: 'x' }); h.close(4000, 'replaced'); } catch (e) {} }
      this.state.acceptWebSocket(ws, ['host']); ws.serializeAttachment({ role: 'host', id });
      await this.state.storage.put('host', id); await this.state.storage.delete('goneAt'); await this.state.storage.deleteAlarm();
      ws.send(J({ k: 'ok' }));
      for (const g of this.state.getWebSockets('g')) { const a = att(g); if (a.p) ws.send(J({ k: 'p', from: a.id, p: a.p })); try { g.send(J({ k: 'hostback' })); } catch (e) {} }
    } else {
      const hostId = await this.state.storage.get('host');
      const goneAt = await this.state.storage.get('goneAt');
      const alive = hosts.length > 0 || (hostId && goneAt && Date.now() - goneAt < GRACE_MS);
      if (!alive) { this.state.acceptWebSocket(ws, ['x']); ws.serializeAttachment({ role: 'x' }); ws.send(J({ k: 'err', code: 'peer-unavailable' })); ws.close(4004, 'no host'); return new Response(null, { status: 101, webSocket: client }); }
      let keepP = null;
      for (const o of this.state.getWebSockets('g:' + id)) { const a = att(o); if (a.p) keepP = a.p; try { o.serializeAttachment({ role: 'x' }); o.close(4000, 'replaced'); } catch (e) {} }
      if (this.state.getWebSockets('g').filter(g => att(g).role === 'g').length >= 40) { this.state.acceptWebSocket(ws, ['x']); ws.serializeAttachment({ role: 'x' }); ws.send(J({ k: 'err', code: 'full' })); ws.close(4029, 'full'); return new Response(null, { status: 101, webSocket: client }); }
      this.state.acceptWebSocket(ws, ['g', 'g:' + id]); ws.serializeAttachment({ role: 'g', id, p: keepP });
      ws.send(J({ k: 'ok' }));
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, msg) {
    if (typeof msg !== 'string') { this.audio(ws, msg); return; }
    if (msg.length > 200000) return;
    const a = att(ws); let d; try { d = JSON.parse(msg); } catch (e) { return; }
    if (!d || typeof d !== 'object') return;
    if (d.k === 'ping') { try { ws.send('{"k":"pong"}'); } catch (e) {} return; }
    if (a.role === 'host' && d.k === 'e' && typeof d.t === 'string') {
      const out = J({ k: 'e', t: d.t, d: d.d });
      for (const g of this.state.getWebSockets('g')) { if (att(g).role === 'g') try { g.send(out); } catch (e) {} }
    } else if (a.role === 'g' && d.k === 'p' && d.p && typeof d.p === 'object') {
      const ps = J(d.p); if (ps.length > 4000) return;
      if (ps.length < 1800) { try { ws.serializeAttachment({ role: 'g', id: a.id, p: d.p }); } catch (e) {} }
      const out = J({ k: 'p', from: a.id, p: d.p });
      for (const h of this.state.getWebSockets('host')) { if (att(h).role === 'host') try { h.send(out); } catch (e) {} }
    }
  }

  // Voice chat: chuyển gói tiếng (đã nén) cho mọi người khác trong phòng. Tối đa 6 người nói cùng lúc.
  audio(ws, buf) {
    const a = att(ws); if (a.role !== 'host' && a.role !== 'g') return;
    const u = new Uint8Array(buf); if (!u.length || u.length > 6000) return;
    const now = Date.now(); this.spk = this.spk || new Map();
    for (const [k, t] of this.spk) if (now - t > 1500) this.spk.delete(k);
    if (!this.spk.has(a.id) && this.spk.size >= 6) return;
    this.spk.set(a.id, now);
    const id = new TextEncoder().encode(a.id).subarray(0, 64), out = new Uint8Array(1 + id.length + u.length);
    out[0] = id.length; out.set(id, 1); out.set(u, 1 + id.length);
    for (const o of this.state.getWebSockets()) { if (o === ws) continue; const r = att(o).role; if (r === 'host' || r === 'g') try { o.send(out); } catch (e) {} }
  }

  async webSocketClose(ws) { await this.gone(ws); }
  async webSocketError(ws) { await this.gone(ws); }

  async gone(ws) {
    const a = att(ws);
    if (a.role === 'host') {
      try { ws.serializeAttachment({ role: 'x' }); } catch (e) {}
      if (this.state.getWebSockets('host').some(h => h !== ws && att(h).role === 'host')) return;
      await this.state.storage.put('goneAt', Date.now());
      await this.state.storage.setAlarm(Date.now() + GRACE_MS);
      for (const g of this.state.getWebSockets('g')) { if (att(g).role === 'g') try { g.send(J({ k: 'hostaway' })); } catch (e) {} }
    } else if (a.role === 'g') {
      try { ws.serializeAttachment({ role: 'x' }); } catch (e) {}
      const out = J({ k: 'left', from: a.id });
      for (const h of this.state.getWebSockets('host')) { if (att(h).role === 'host') try { h.send(out); } catch (e) {} }
    }
  }

  async alarm() {
    if (this.state.getWebSockets('host').some(h => att(h).role === 'host')) return;
    for (const g of this.state.getWebSockets('g')) { try { g.send(J({ k: 'hostleft' })); g.close(4002, 'host left'); } catch (e) {} }
    await this.state.storage.deleteAll();
  }
}

// Worker này chỉ chứa Durable Object; game gọi qua Pages Function /api/room/<mã>.
// Khi chạy thử cục bộ (biến LOCAL_ASSETS), nó cũng phục vụ luôn trang game.
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    const m = /^\/api\/room\/(\d{4})$/.exec(u.pathname);
    if (m && env.ROOMS) return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(req);
    if (env.ASSETS) return env.ASSETS.fetch(req);
    return new Response('Lo To Hard-Teached rooms', { status: 200 });
  }
};
