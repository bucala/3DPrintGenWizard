// API synchronizácie: ukladá len end-to-end zašifrované dáta (AES-GCM v prehliadači) pod ID = SHA-256 synchronizačného kódu.
// Server nikdy nevidí kód ani obsah. Binding: env.SYNC (Workers KV).
import { handleAccounts } from './accounts.js';
import { SECURITY_HEADERS, csrfError } from './security.js';
import { mailConfigured } from './mail.js';
import { accessConfigured, accessIdentity } from './access.js';

const MAX_BYTES = 1024 * 1024;
const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...SECURITY_HEADERS },
});

export async function handleApi(request, env) {
  const url = new URL(request.url);
  const csrf = csrfError(request, url);
  if (csrf) return json({ error: csrf }, 403);
  // Cloudflare Access: bez platného podpísaného tokenu sa API vôbec nepoužije (obrana do hĺbky za bránou Access).
  let access = null;
  if (accessConfigured(env) && url.pathname !== '/api/health') {
    access = await accessIdentity(request, env).catch(() => null);
    if (!access) return json({ error: 'access_required' }, 401);
  }
  if (/^\/api\/(auth|team|data)(\/|$)/.test(url.pathname)) return handleAccounts(request, env, access);
  const m = url.pathname.match(/^\/api\/sync\/([0-9a-f]{64})$/);
  if (url.pathname === '/api/health') return json({ ok: true, sync: Boolean(env.SYNC), accounts: Boolean(env.DB), mail: mailConfigured(env), access: accessConfigured(env) });
  if (!m) return json({ error: 'not_found' }, 404);
  if (!env.SYNC) return json({ error: 'sync_unavailable' }, 503);
  const key = `sync:${m[1]}`;
  if (request.method === 'GET') {
    const v = await env.SYNC.get(key);
    return v ? new Response(v, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...SECURITY_HEADERS } }) : json({ error: 'not_found' }, 404);
  }
  if (request.method === 'PUT') {
    const len = Number(request.headers.get('Content-Length') || 0);
    if (len > MAX_BYTES) return json({ error: 'too_large' }, 413);
    const text = await request.text();
    if (text.length > MAX_BYTES) return json({ error: 'too_large' }, 413);
    let body;
    try { body = JSON.parse(text); } catch { return json({ error: 'bad_json' }, 400); }
    const box = body?.box;
    if (!box || box.v !== 1 || typeof box.iv !== 'string' || typeof box.data !== 'string' || typeof body.updated !== 'string') return json({ error: 'bad_payload' }, 400);
    const record = JSON.stringify({ box, updated: body.updated, device: String(body.device || '').slice(0, 60) });
    // Neaktívne záznamy sa po roku automaticky zmažú.
    await env.SYNC.put(key, record, { expirationTtl: 60 * 60 * 24 * 365 });
    return json({ ok: true, updated: body.updated });
  }
  if (request.method === 'DELETE') { await env.SYNC.delete(key); return json({ ok: true }); }
  return json({ error: 'method_not_allowed' }, 405);
}
