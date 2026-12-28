// Kujon: zápisky a hodnocení, které někdo dobrovolně poslal. Cloudflare Worker + D1, v rámci bezplatného tarifu.
// Slouží k ručnímu zlepšování pravidel čtení. Nic odsud nejde veřejně číst, žádné účty, cookies ani IP adresy.
//
// POST /v1/notes      { text, lang, level, subject, kind, v }            → { id, key }   key zná jen odesílatel
// POST /v1/notes/del  { id, key }                                        → { ok }        smaže zápisky i z hodnocení odkaz
// POST /v1/feedback   { score: 1–5, tags, comment, stats, lang, level, v, note?: { id, key }, dropped? } → { ok }
//
// Proti spamu se na jeden den uloží otisk IP adresy s tajnou solí, další den se smaže. Zápisky se mažou po roce.
const ORIGIN = 'https://kujon.hrot.org', TEXT = 300000, BODY = 1300000, PER_DAY = 40, TOTAL = 300e6, YEAR = 365 * 864e5;
const TAGS = ['miss', 'junk', 'wrong', 'read', 'good'], RULES = /^[a-z]$/;
const str = (v, n) => typeof v === 'string' ? v.replace(/\u0000/g, '').slice(0, n) : '', hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), rnd = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const meta = o => [['cs', 'en'].includes(o.lang) ? o.lang : '', ['vs', 'ss', 'zs'].includes(o.level) ? o.level : ''];
const day = t => new Date(t).toISOString().slice(0, 10);

// An IPv6 /64 block counts as one address: a phone gets billions of them, so the limit would mean nothing.
export function netOf(ip) {
  if (!ip.includes(':')) return ip;
  const [a, b = ''] = ip.split('::'), L = a ? a.split(':') : [], R = b ? b.split(':') : [];
  const all = ip.includes('::') ? [...L, ...Array(Math.max(0, 8 - L.length - R.length)).fill('0'), ...R] : L;
  return all.slice(0, 4).map(x => (parseInt(x, 16) || 0).toString(16)).join(':') + '::/64';
}

export async function clean(env, now) {
  await env.DB.batch([env.DB.prepare('DELETE FROM rate WHERE day < ?').bind(day(now)), env.DB.prepare('DELETE FROM notes WHERE ts < ?').bind(now - YEAR), env.DB.prepare('DELETE FROM feedback WHERE ts < ?').bind(now - 2 * YEAR)]);
}
async function handle(req, env, now) {
  const url = new URL(req.url), DB = env.DB, no = (status, error) => ({ status, body: { error } });
  if (req.method !== 'POST') return no(405, 'method');
  if (req.headers.get('Origin') !== ORIGIN) return no(403, 'origin');
  if (+req.headers.get('Content-Length') > BODY) return no(413, 'size');
  const raw = await req.text(); if (raw.length > BODY) return no(413, 'size');
  let o; try { o = JSON.parse(raw); } catch { return no(400, 'json'); } if (!o || typeof o !== 'object' || Array.isArray(o)) return no(400, 'json');
  const own = async (id, key) => /^[0-9a-f]{24}$/.test(id) && /^[0-9a-f]{48}$/.test(key) && await DB.prepare('SELECT id FROM notes WHERE id = ? AND k = ?').bind(id, await sha(key)).first();
  if (url.pathname === '/v1/notes/del') { // mazat jde vždycky, i po vyčerpání denního limitu
    if (!await own(o.id, o.key)) return { status: 200, body: { ok: 1 } };
    await DB.batch([DB.prepare('DELETE FROM notes WHERE id = ?').bind(o.id), DB.prepare('UPDATE feedback SET note = NULL, dropped = NULL WHERE note = ?').bind(o.id)]); return { status: 200, body: { ok: 1 } };
  }
  if (!['/v1/notes', '/v1/feedback'].includes(url.pathname)) return no(404, 'path');
  const h = (await sha(`${env.SALT}|${day(now)}|${netOf(req.headers.get('CF-Connecting-IP') || '')}`)).slice(0, 32);
  const r = await DB.prepare('INSERT INTO rate (h, day, n) VALUES (?, ?, 1) ON CONFLICT (h, day) DO UPDATE SET n = n + 1 RETURNING n').bind(h, day(now)).first(); if (r.n > PER_DAY) return no(429, 'rate');
  const [lang, level] = meta(o), v = str(o.v, 12);
  if (url.pathname === '/v1/notes') {
    const text = str(o.text, TEXT).trim(); if (text.length < 40) return no(400, 'text');
    const used = await DB.prepare('SELECT COALESCE(SUM(len), 0) AS n FROM notes').first(); if (used.n + text.length > TOTAL) return no(507, 'full');
    const id = rnd(12), key = rnd(24); await DB.prepare('INSERT INTO notes (id, k, ts, lang, level, subject, kind, v, len, text) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(id, await sha(key), now, lang, level, str(o.subject, 80), str(o.kind, 8).replace(/[^a-z0-9]/gi, ''), v, text.length, text).run();
    return { status: 200, body: { id, key } };
  }
  const score = o.score | 0; if (score < 1 || score > 5) return no(400, 'score');
  const stats = {}; for (const [k, x] of Object.entries(o.stats && typeof o.stats === 'object' ? o.stats : {}).slice(0, 30)) if (RULES.test(k) && Array.isArray(x)) stats[k] = [Math.min(9999, x[0] >>> 0), Math.min(9999, x[1] >>> 0)];
  const note = o.note && await own(o.note.id, o.note.key) ? o.note.id : null;
  // Vyhozené kartičky jsou text ze zápisků, proto se ukládají, jen když člověk poslal i zápisky.
  const dropped = note && Array.isArray(o.dropped) ? JSON.stringify(o.dropped.slice(0, 80).map(x => str(x, 160))) : null;
  await DB.prepare('INSERT INTO feedback (id, ts, lang, level, v, score, tags, comment, stats, note, dropped) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(rnd(12), now, lang, level, v, score, (Array.isArray(o.tags) ? o.tags : []).filter(t => TAGS.includes(t)).join(','), str(o.comment, 2000).trim(), JSON.stringify(stats), note, dropped).run();
  return { status: 200, body: { ok: 1 } };
}
export default {
  async fetch(req, env) {
    const head = { 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: head });
    let r; try { r = await handle(req, env, Date.now()); } catch (e) { console.error(e); r = { status: 500, body: { error: 'server' } }; }
    return new Response(JSON.stringify(r.body), { status: r.status, headers: { ...head, 'Content-Type': 'application/json' } });
  },
  async scheduled(ev, env) { await clean(env, Date.now()); }
};
