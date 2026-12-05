// Cloudflare Pages Function: cấp thông tin máy chủ chuyển tiếp (TURN) cho phòng online.
// Cách 1 (miễn phí, không cần thẻ): Metered.ca. Biến bí mật: METERED_DOMAIN (vd ten-app.metered.live) và METERED_API_KEY.
// Cách 2: Cloudflare Realtime TURN. Biến bí mật: TURN_KEY_ID và TURN_KEY_API_TOKEN.
const H = { 'content-type': 'application/json', 'cache-control': 'no-store' };
const out = (iceServers, extra) => new Response(JSON.stringify(Object.assign({ iceServers }, extra || {})), { status: 200, headers: H });
export async function onRequestGet({ env }) {
  try {
    if (env.METERED_DOMAIN && env.METERED_API_KEY) {
      const dom = String(env.METERED_DOMAIN).replace(/^https?:\/\//, '').replace(/\/.*$/, '');
      const r = await fetch(`https://${dom}/api/v1/turn/credentials?apiKey=${encodeURIComponent(env.METERED_API_KEY)}`);
      if (r.ok) { const j = await r.json(); if (Array.isArray(j) && j.length) return out(j); }
    }
    if (env.TURN_KEY_ID && env.TURN_KEY_API_TOKEN) {
      const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, {
        method: 'POST', headers: { Authorization: `Bearer ${env.TURN_KEY_API_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ ttl: 86400 })
      });
      if (r.ok) { const j = await r.json(); return out(j.iceServers || []); }
    }
  } catch (e) {}
  return out([]);
}
