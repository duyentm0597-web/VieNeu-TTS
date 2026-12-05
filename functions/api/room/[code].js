// Pages Function: chuyển kết nối WebSocket của phòng /api/room/<mã 4 số> tới máy chủ phòng (Durable Object trong Worker loto-rooms).
export async function onRequest({ request, env, params }) {
  const code = String(params.code || '');
  if (!/^\d{4}$/.test(code)) return new Response('bad room', { status: 400 });
  if (request.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
  if (!env.ROOMS) return new Response('rooms not configured', { status: 503 });
  return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
}
