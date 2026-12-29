// Server-side admin gate for Yasser Chkiwa portfolio (free Vercel Function).
// Protects the admin panel entry. NOTE: portfolio edits themselves are still
// stored in the browser's localStorage (no backend storage yet), so this
// protects access to the panel on this site, not synced/published content.
// Env: ADMIN_CODE_HASH = sha256 hex of "yc::" + owner code (set in Vercel,
// never in client code). Rotate by updating that env var and redeploying.
const crypto = require('crypto');

const fails = new Map(); // ipHash -> {n, until} (per-instance; see note below)
function ipOf(req) { return (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown'; }
function ipHash(req) { return crypto.createHash('sha256').update(ipOf(req) + '.' + (process.env.ADMIN_CODE_HASH || '')).digest('hex').slice(0, 32); }
function codeOk(code) {
  if (!code || !process.env.ADMIN_CODE_HASH) return false;
  const h = crypto.createHash('sha256').update('yc::' + String(code)).digest('hex');
  const want = Buffer.from(process.env.ADMIN_CODE_HASH);
  return want.length === 64 && crypto.timingSafeEqual(Buffer.from(h), want);
}
function sessionToken() {
  const exp = Date.now() + 8 * 3600 * 1000;
  const sig = crypto.createHmac('sha256', process.env.ADMIN_CODE_HASH || 'x').update('admin.' + exp).digest('hex');
  return exp + '.' + sig;
}
function sessionOk(req) {
  const m = /(?:^|;\s*)yc_admin=([^;]+)/.exec(req.headers.cookie || '');
  if (!m || !process.env.ADMIN_CODE_HASH) return false;
  let exp, sig; try { [exp, sig] = decodeURIComponent(m[1]).split('.'); } catch (e) { return false; }
  if (!exp || +exp < Date.now()) return false;
  const good = crypto.createHmac('sha256', process.env.ADMIN_CODE_HASH).update('admin.' + exp).digest('hex');
  return !!sig && sig.length === good.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good));
}
function originOk(req) {
  const o = req.headers.origin;
  if (!o) return true; // same-origin GETs / curl; cookie is SameSite=Strict anyway
  try { return new URL(o).host === req.headers.host; } catch (e) { return false; }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json');
  if (!originOk(req)) { res.statusCode = 403; return res.end(JSON.stringify({ ok: false, error: 'origin' })); }
  if (req.method === 'GET') {
    const ok = sessionOk(req);
    res.statusCode = ok ? 200 : 401;
    return res.end(JSON.stringify({ ok }));
  }
  if (req.method !== 'POST') { res.statusCode = 405; return res.end(JSON.stringify({ ok: false })); }
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  body = body || {};
  if (body.action === 'logout') {
    res.setHeader('Set-Cookie', 'yc_admin=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0');
    return res.end(JSON.stringify({ ok: true }));
  }
  if (body.action !== 'login') { res.statusCode = 400; return res.end(JSON.stringify({ ok: false })); }
  const key = ipHash(req), now = Date.now();
  const rec = fails.get(key) || { n: 0, until: 0 };
  if (now < rec.until) { res.statusCode = 429; return res.end(JSON.stringify({ ok: false, error: 'locked' })); }
  const code = String(body.code || '').slice(0, 128);
  if (codeOk(code)) {
    fails.delete(key);
    res.setHeader('Set-Cookie', 'yc_admin=' + encodeURIComponent(sessionToken()) + '; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800');
    return res.end(JSON.stringify({ ok: true }));
  }
  rec.n += 1;
  if (rec.n >= 5) { rec.until = now + 5 * 60 * 1000; rec.n = 0; }
  fails.set(key, rec);
  await sleep(600); // slow down guessing
  res.statusCode = 401;
  return res.end(JSON.stringify({ ok: false }));
};
