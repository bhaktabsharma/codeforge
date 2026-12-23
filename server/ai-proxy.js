// Optional hosted AI backend (Cloudflare Worker). Deployed separately from GitHub Pages.
// The Origin check is not authentication: the daily quota and a provider spending cap are the real limits.
const memory = new Map(); // fallback counter; bind a KV namespace named QUOTA for a durable one

export async function handle(request, env, fetcher = fetch, now = new Date()) {
  const origin = request.headers.get('Origin') || '';
  const allowed = origin !== '' && origin === env.AI_ALLOWED_ORIGIN;
  const headers = { 'Content-Type': 'application/json', Vary: 'Origin', ...(allowed ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' } : {}) };
  const fail = (status, message) => new Response(JSON.stringify({ error: { message } }), { status, headers });
  if (!allowed) return fail(403, 'Origin not allowed.');
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST' || !new URL(request.url).pathname.endsWith('/chat/completions')) return fail(404, 'Not found.');
  if (env.AI_ENABLED !== 'true') return fail(503, 'Hosted AI is switched off.');

  const raw = await request.text();
  if (raw.length > 16000) return fail(413, 'Request too large.');
  let messages;
  try { messages = JSON.parse(raw).messages; } catch { return fail(400, 'Invalid JSON.'); }
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 6 || !messages.every((m) => m && ['system', 'user', 'assistant'].includes(m.role) && typeof m.content === 'string')) return fail(400, 'Invalid messages.');

  const key = `${now.toISOString().slice(0, 10)}:${request.headers.get('CF-Connecting-IP') || 'unknown'}`;
  const used = Number((env.QUOTA ? await env.QUOTA.get(key) : memory.get(key)) || 0);
  if (used >= Number(env.AI_DAILY_QUOTA_PER_CLIENT || 30)) return fail(429, 'Daily limit reached.');
  if (env.QUOTA) await env.QUOTA.put(key, String(used + 1), { expirationTtl: 172800 });
  else { if (memory.size > 10000) memory.clear(); memory.set(key, used + 1); }

  try {
    const upstream = await fetcher(`${env.AI_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.AI_API_KEY}` },
      body: JSON.stringify({ model: env.AI_MODEL, max_tokens: 700, messages: messages.map(({ role, content }) => ({ role, content })) }),
      signal: AbortSignal.timeout(20000),
    });
    if (!upstream.ok) { console.log('provider status', upstream.status); return fail(502, 'The AI provider is unavailable.'); }
    const data = await upstream.json();
    return new Response(JSON.stringify({ choices: [{ message: { content: String(data.choices?.[0]?.message?.content ?? '') } }] }), { headers });
  } catch {
    return fail(502, 'The AI provider is unavailable.');
  }
}

export default { fetch: (request, env) => handle(request, env) };
