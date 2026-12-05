// Cloudflare Pages Function: cấp thông tin TURN tạm thời (24 giờ) cho phòng online.
// Cần 2 biến bí mật trên Cloudflare Pages: TURN_KEY_ID và TURN_KEY_API_TOKEN.
export async function onRequestGet({ env }) {
  const h = { 'content-type': 'application/json', 'cache-control': 'no-store' };
  if (!env.TURN_KEY_ID || !env.TURN_KEY_API_TOKEN) return new Response(JSON.stringify({ iceServers: [] }), { status: 200, headers: h });
  try {
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.TURN_KEY_API_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ttl: 86400 })
    });
    if (!r.ok) return new Response(JSON.stringify({ iceServers: [], err: r.status }), { status: 200, headers: h });
    const j = await r.json();
    return new Response(JSON.stringify({ iceServers: j.iceServers || [] }), { status: 200, headers: h });
  } catch (e) {
    return new Response(JSON.stringify({ iceServers: [] }), { status: 200, headers: h });
  }
}
