/*
 * StudioFlow cloud: accounts, saved project, paired displays, weather and the daily "Hayom Yom".
 * Bindings: DB (D1), MEDIA (R2). Account pages reach it through the site itself (/api), displays reach it directly.
 */
const MINUTE = 60000, DAY = 24 * 60 * MINUTE, ROUNDS = 100000, MAX_PROJECT = 1500000, MAX_IMAGE = 12 * 1024 * 1024, MAX_IMAGES = 200;
const SITE = 'https://studioflow-chi-ten.vercel.app';
const encoder = new TextEncoder();
const hex = buffer => [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join('');
const random = size => hex(crypto.getRandomValues(new Uint8Array(size)));
const sha = async value => hex(await crypto.subtle.digest('SHA-256', typeof value === 'string' ? encoder.encode(value) : value));
const derive = async (password, salt) => hex(await crypto.subtle.deriveBits({ name:'PBKDF2', hash:'SHA-256', salt:encoder.encode(salt), iterations:ROUNDS }, await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']), 256));
const same = (a, b) => { let difference = a.length ^ b.length; for (let i = 0; i < a.length; i += 1) difference |= a.charCodeAt(i) ^ b.charCodeAt(i % b.length); return difference === 0; };
const reply = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers:{ 'content-type':'application/json; charset=utf-8', 'cache-control':'no-store', 'x-content-type-options':'nosniff', ...headers } });
const fail = (status, error) => reply({ error }, status);
const OPEN = { 'access-control-allow-origin':'*', 'access-control-allow-headers':'authorization', 'access-control-max-age':'86400' };
const cookie = (value, age) => `sf_session=${value}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;

async function body(request, limit = 20000) {
  if (Number(request.headers.get('content-length')) > limit * 4) return null;
  const text = await request.text(); if (text.length > limit) return null;
  try { const data = JSON.parse(text); return data && typeof data === 'object' ? data : null; } catch { return null; }
}
async function user(request, env) {
  const token = /(?:^|;\s*)sf_session=([0-9a-f]{64})/.exec(request.headers.get('cookie') || '')?.[1]; if (!token) return null;
  const hash = await sha(token), row = await env.DB.prepare('SELECT u.id, u.name, s.expires FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.hash = ? AND s.expires > ?').bind(hash, Date.now()).first();
  return row && { ...row, session:hash };
}
async function open(env, id, now) {
  const token = random(32);
  await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(now), env.DB.prepare('INSERT INTO sessions VALUES (?, ?, ?)').bind(await sha(token), id, now + 60 * DAY)]);
  return { 'set-cookie':cookie(token, 60 * 86400) };
}
/* Counts a try before it is checked, so parallel guesses are counted too. */
async function blocked(env, key, limit, now) {
  const row = await env.DB.prepare('INSERT INTO attempts VALUES (?1, 1, ?2) ON CONFLICT(key) DO UPDATE SET count = CASE WHEN until < ?3 THEN 1 ELSE count + 1 END, until = CASE WHEN until < ?3 THEN ?2 ELSE until END RETURNING count').bind(key, now + 15 * MINUTE, now).first();
  return row.count > limit;
}
const goodName = value => typeof value === 'string' && value.trim().length >= 3 && value.length <= 60;
const goodPassword = value => typeof value === 'string' && value.length >= 10 && value.length <= 200;

/* ---------- account pages, same origin only ---------- */
async function account(path, request, env, now) {
  const { method } = request, write = method !== 'GET';
  if (write && request.headers.get('x-studioflow') !== '1') return fail(403, 'forbidden');
  if (path === 'setup' && method === 'POST') {
    const data = await body(request); if (!data || !goodName(data.name) || !goodPassword(data.password)) return fail(400, 'details');
    if (await blocked(env, 'setup', 20, now)) return fail(429, 'wait');
    const used = await env.DB.prepare('DELETE FROM invites WHERE hash = ? AND expires > ? RETURNING hash').bind(await sha(String(data.code || '')), now).first(); if (!used) return fail(403, 'code');
    const id = random(12), salt = random(16);
    try { await env.DB.prepare('INSERT INTO users VALUES (?, ?, ?, ?, ?)').bind(id, data.name.trim().toLowerCase(), salt, await derive(data.password, salt), now).run(); }
    catch { await env.DB.prepare('INSERT OR IGNORE INTO invites VALUES (?, ?)').bind(used.hash, now + DAY).run(); return fail(409, 'taken'); }
    return reply({ name:data.name.trim().toLowerCase() }, 200, await open(env, id, now));
  }
  if (path === 'login' && method === 'POST') {
    const data = await body(request); if (!data || typeof data.name !== 'string' || typeof data.password !== 'string' || data.password.length > 200) return fail(400, 'details');
    const name = data.name.trim().toLowerCase().slice(0, 60), key = `login:${name}`;
    if (await blocked(env, key, 10, now) || await blocked(env, 'login', 200, now)) return fail(429, 'wait');
    const row = await env.DB.prepare('SELECT * FROM users WHERE name = ?').bind(name).first(), hash = await derive(data.password, row?.salt || 'none');
    if (!row || !same(hash, row.hash)) return fail(401, 'login');
    await env.DB.prepare('DELETE FROM attempts WHERE key = ? OR until < ?').bind(key, now).run();
    return reply({ name:row.name }, 200, await open(env, row.id, now));
  }
  const me = await user(request, env); if (!me) return fail(401, 'signed-out');
  if (path === 'me') return reply({ name:me.name });
  if (path === 'logout' && write) { await env.DB.prepare('DELETE FROM sessions WHERE hash = ?').bind(me.session).run(); return reply({}, 200, { 'set-cookie':cookie('', 0) }); }
  if (path === 'password' && method === 'POST') {
    const data = await body(request); if (!data || typeof data.old !== 'string' || !goodPassword(data.password)) return fail(400, 'details');
    if (await blocked(env, `password:${me.id}`, 10, now)) return fail(429, 'wait');
    const row = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(me.id).first(); if (!same(await derive(data.old, row.salt), row.hash)) return fail(401, 'login');
    const salt = random(16), hash = await derive(data.password, salt);
    await env.DB.batch([env.DB.prepare('UPDATE users SET salt = ?, hash = ? WHERE id = ?').bind(salt, hash, me.id), env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND hash <> ?').bind(me.id, me.session)]);
    return reply({});
  }
  if (path === 'project' && method === 'GET') {
    const known = Number(new URL(request.url).searchParams.get('v')), row = await env.DB.prepare('SELECT version FROM projects WHERE user_id = ?').bind(me.id).first();
    if (!row) return reply({ version:0 }); if (row.version === known) return reply({ version:known });
    const full = await env.DB.prepare('SELECT version, body FROM projects WHERE user_id = ?').bind(me.id).first(); return reply({ version:full.version, project:JSON.parse(full.body) });
  }
  if (path === 'project' && method === 'PUT') {
    const data = await body(request, MAX_PROJECT); if (!data || !Number.isInteger(data.base) || !Array.isArray(data.project?.screens) || !data.project.screens.length) return fail(400, 'details');
    const text = JSON.stringify({ screens:data.project.screens, settings:data.project.settings || {} });
    const row = data.base === 0 ? await env.DB.prepare('INSERT INTO projects VALUES (?, 1, ?, ?) ON CONFLICT(user_id) DO NOTHING RETURNING version').bind(me.id, text, now).first() : await env.DB.prepare('UPDATE projects SET version = version + 1, body = ?, updated = ? WHERE user_id = ? AND version = ? RETURNING version').bind(text, now, me.id, data.base).first();
    return row ? reply({ version:row.version }) : fail(409, 'newer');
  }
  if (path === 'media' && method === 'POST') {
    const size = Number(request.headers.get('content-length')), type = request.headers.get('content-type'); if (!/^image\/(png|jpeg|webp|gif)$/.test(type || '')) return fail(415, 'type'); if (size > MAX_IMAGE) return fail(413, 'size');
    const bytes = await request.arrayBuffer(); if (!bytes.byteLength || bytes.byteLength > MAX_IMAGE) return fail(413, 'size');
    const id = await sha(bytes), key = `${me.id}/${id}`;
    if (!await env.MEDIA.head(key)) { const list = await env.MEDIA.list({ prefix:`${me.id}/`, limit:MAX_IMAGES + 1 }); if (list.objects.length >= MAX_IMAGES) await tidy(env, me.id, now); await env.MEDIA.put(key, bytes, { httpMetadata:{ contentType:type } }); }
    return reply({ id:key });
  }
  if (path === 'devices' && method === 'GET') return reply({ devices:(await env.DB.prepare('SELECT id, name, seen FROM devices WHERE user_id = ? ORDER BY created').bind(me.id).all()).results });
  if (path === 'devices' && method === 'POST') {
    const data = await body(request), code = String(data?.code || '').replace(/\D/g, ''); if (code.length !== 6) return fail(400, 'details');
    if (await blocked(env, `pair:${me.id}`, 20, now)) return fail(429, 'wait');
    const row = await env.DB.prepare('UPDATE devices SET user_id = ?, name = ?, code = NULL WHERE code = ? AND user_id IS NULL AND created > ? RETURNING id').bind(me.id, String(data.name || 'מסך').slice(0, 60), code, now - 30 * MINUTE).first();
    return row ? reply({ id:row.id }) : fail(404, 'code');
  }
  const device = /^devices\/([0-9a-f]{24})$/.exec(path)?.[1];
  if (device && method === 'DELETE') { await env.DB.prepare('DELETE FROM devices WHERE id = ? AND user_id = ?').bind(device, me.id).run(); return reply({}); }
  return fail(404, 'missing');
}
/* Pictures that the saved project no longer uses are removed once the limit is reached. */
async function tidy(env, id, now) {
  const text = (await env.DB.prepare('SELECT body FROM projects WHERE user_id = ?').bind(id).first())?.body || '', list = await env.MEDIA.list({ prefix:`${id}/` });
  const old = list.objects.filter(item => !text.includes(item.key) && now - item.uploaded.getTime() > DAY).map(item => item.key); if (old.length) await env.MEDIA.delete(old);
}

/* ---------- displays and public data ---------- */
async function shared(path, request, env, now) {
  const url = new URL(request.url), { method } = request;
  if (path === 'pair' && method === 'POST') {
    await env.DB.prepare('DELETE FROM devices WHERE user_id IS NULL AND created < ?').bind(now - 30 * MINUTE).run();
    if ((await env.DB.prepare('SELECT COUNT(*) AS n FROM devices WHERE user_id IS NULL').first()).n >= 300) return fail(429, 'wait');
    for (let i = 0; i < 5; i += 1) {
      const token = random(32), code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
      const row = await env.DB.prepare('INSERT INTO devices (id, token, code, seen, created) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING id').bind(random(12), await sha(token), code, now, now).first(); if (row) return reply({ code, token });
    }
    return fail(503, 'again');
  }
  if (path === 'display' && method === 'GET') {
    const token = /^Bearer ([0-9a-f]{64})$/.exec(request.headers.get('authorization') || '')?.[1]; if (!token) return fail(401, 'unknown');
    const row = await env.DB.prepare('SELECT d.id, d.user_id, d.seen, d.created, p.version FROM devices d LEFT JOIN projects p ON p.user_id = d.user_id WHERE d.token = ?').bind(await sha(token)).first(); if (!row || (!row.user_id && row.created < now - 30 * MINUTE)) return fail(401, 'unknown');
    if (!row.user_id) return reply({ state:'waiting' });
    if (now - row.seen > 2 * MINUTE) await env.DB.prepare('UPDATE devices SET seen = ? WHERE id = ?').bind(now, row.id).run();
    if (!row.version) return reply({ state:'empty' }); if (row.version === Number(url.searchParams.get('v'))) return reply({ state:'ready', version:row.version });
    const full = await env.DB.prepare('SELECT version, body FROM projects WHERE user_id = ?').bind(row.user_id).first(); return reply({ state:'ready', version:full.version, project:JSON.parse(full.body) });
  }
  const media = /^media\/([0-9a-f]{24}\/[0-9a-f]{64})$/.exec(path)?.[1];
  if (media && method === 'GET') {
    const file = await env.MEDIA.get(media); if (!file) return fail(404, 'missing');
    return new Response(file.body, { headers:{ 'content-type':file.httpMetadata.contentType, 'cache-control':'public, max-age=31536000, immutable', 'x-content-type-options':'nosniff', 'content-security-policy':"default-src 'none'" } });
  }
  if (path === 'hayom' && method === 'GET') return hayom(Number(url.searchParams.get('day')), env, now);
  if (path === 'weather' && method === 'GET') return weather(Number(url.searchParams.get('lat')), Number(url.searchParams.get('lon')), env, now);
  return null;
}
const recall = (env, key) => env.DB.prepare('SELECT body, expires FROM cache WHERE key = ?').bind(key).first();
const keep = (env, key, text, expires) => env.DB.prepare('INSERT INTO cache VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET body = excluded.body, expires = excluded.expires').bind(key, text, expires).run();

/*
 * The daily saying. First ChabadText (text.chabadpedia.com, CC BY-NC-SA: credit, non-commercial), which has a page for every Hebrew day,
 * then chabad.info (reuse with credit, chabad.info/policy) when a day there is missing or still has Yiddish. Each day is read once and kept.
 */
const MONTHS = { Tishri:'תשרי', Heshvan:'חשוון', Kislev:'כסלו', Tevet:'טבת', Shevat:'שבט', Adar:'אדר', 'Adar I':"אדר א'", 'Adar II':"אדר ב'", Nisan:'ניסן', Iyar:'אייר', Sivan:'סיוון', Tamuz:'תמוז', Av:'מנחם אב', Elul:'אלול' };
export function hebrewTitle(day) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-u-ca-hebrew', { timeZone:'UTC', day:'numeric', month:'long' }).formatToParts(new Date(day * DAY + DAY / 2)).map(part => [part.type, part.value])), n = Number(parts.day);
  const letters = n === 15 ? 'טו' : n === 16 ? 'טז' : ['', 'י', 'כ', 'ל'][Math.floor(n / 10)] + ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'][n % 10];
  return `${letters.length > 1 ? `${letters.slice(0, -1)}"${letters.slice(-1)}` : `${letters}'`} ${MONTHS[parts.month]}`;
}
const YIDDISH = /^(איז|דער|די|דאס|דעם|און|ניט|האט|האבן|מען|וואס|פון|מיט|א|אז|אין|צו|זיך|אויף|דאך|ער|עס|זיי|וועט|בא|אן|קען|דארף|ווי)$/;
const yiddish = line => { const words = line.replace(/["'״׳.,:;()[\]\-–]/g, ' ').split(/\s+/).filter(Boolean); return words.length ? words.filter(word => YIDDISH.test(word)).length / words.length : 0; };
/* Wiki text to plain lines. When a translation follows the original, Hebrew lines of the original stay and Yiddish ones give way to it. */
export function plain(source) {
  const text = source.replace(/<noinclude>[\s\S]*?<\/noinclude>/g, '').replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>|<!--[\s\S]*?-->/g, '').replace(/<br\s*\/?>/gi, '\n').replace(/^=+[^=\n]+=+\s*$/gm, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\{\{[^{}]*\}\}/g, '').replace(/<[^>]+>/g, '').replace(/'{2,}/g, '').replace(/^[:*#]+\s*/gm, '').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/-{4,}/g, '\n----\n');
  const label = /^\s*תרגום[^:\n]{0,25}:?\s*/m, at = text.search(label), lines = at < 0 ? text.split('\n') : [...text.slice(0, at).split('\n').filter(line => yiddish(line) < .06), ...text.slice(at).replace(new RegExp(label.source, 'gm'), '').split('\n')];
  return lines.map(line => line.trim()).filter(line => line && !/^-+$/.test(line)).join('\n').slice(0, 3000);
}
async function hayom(day, env, now) {
  const today = Math.floor(now / DAY); if (!Number.isInteger(day) || Math.abs(day - today) > 8) return fail(400, 'day');
  const key = `hayom:${day}`, saved = await recall(env, key); if (saved && saved.expires > now) return reply(JSON.parse(saved.body), 200, { 'cache-control':'public, max-age=1800' });
  let wiki = '', info = '';
  try {
    const answer = await fetch(`${env.WIKI_URL || 'https://text.chabadpedia.com/api.php'}?format=json&action=query&redirects=1&prop=revisions&rvprop=content&rvslots=main&titles=${encodeURIComponent(`תבנית:היום יום/${hebrewTitle(day)}`)}`, { headers:{ 'user-agent':`StudioFlow/1.0 ${SITE}` }, signal:AbortSignal.timeout(15000) });
    if (answer.ok) wiki = plain(Object.values((await answer.json()).query.pages)[0].revisions?.[0].slots.main['*'] || '');
  } catch (error) { console.warn('hayom wiki', error?.message); }
  const clean = wiki && !wiki.split('\n').some(line => yiddish(line) > .12);
  if (!clean) try {
    const answer = await fetch(`${env.HAYOM_URL || 'https://old2.ih.chabad.info/index.php'}?url=ctt_he&us=1&mode=hy&ms=${day + 2440588}`, { signal:AbortSignal.timeout(15000) });
    if (answer.ok) info = saying(new TextDecoder('windows-1255').decode(await answer.arrayBuffer()));
  } catch (error) { console.warn('hayom info', error?.message); }
  const result = clean || (wiki && !info) ? { text:wiki, credit:'מתוך חב״דטקסט' } : { text:info, credit:info ? 'באדיבות חב״ד אינפו' : '' };
  await keep(env, key, JSON.stringify(result), now + (result.text ? 30 * DAY : 20 * MINUTE)); return reply(result);
}
/* The page has a line with the date and the year of the original, a list of lessons, an empty line, then the saying. */
export function saying(html) {
  const entities = { quot:'"', amp:'&', lt:'<', gt:'>', nbsp:' ', '#39':"'" };
  const block = [...html.matchAll(/<div[^>]*>((?:(?!<\/?div)[\s\S])*?)<\/div>/gi)].map(match => match[1]).find(part => /\(תש"[גד]\)/.test(part.replace(/&quot;/g, '"'))); if (!block) return '';
  const lines = block.replace(/\s*\n\s*/g, ' ').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&([a-z]+|#\d+);/gi, (all, name) => entities[name.toLowerCase()] ?? (/^#\d+$/.test(name) ? String.fromCodePoint(Number(name.slice(1)) % 1114112) : all)).split('\n').map(line => line.trim());
  const start = lines.findIndex(line => /\(תש"[גד]\)/.test(line)), rest = lines.slice(start + 1), last = rest.findLastIndex(line => /^(שיעורים|חומש|תהלים|תהילים|תניא)\s*:/.test(line));
  return rest.slice(last + 1).filter(line => line && !line.includes('\uFFFD')).join('\n').slice(0, 3000);
}

/* MET Norway: free for any use with credit. It asks for a name in the request and for caching. */
async function weather(lat, lon, env, now) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 65 || Math.abs(lon) > 180) return fail(400, 'place');
  const place = [lat.toFixed(1), lon.toFixed(1)], key = `weather:${place}`, saved = await recall(env, key); if (saved && saved.expires > now) return reply({ hours:JSON.parse(saved.body) });
  if (!saved) {
    await env.DB.prepare("DELETE FROM cache WHERE key LIKE 'weather:%' AND expires < ?").bind(now - DAY).run();
    if ((await env.DB.prepare("SELECT COUNT(*) AS n FROM cache WHERE key LIKE 'weather:%'").first()).n >= 400) return fail(429, 'wait');
  }
  try {
    const answer = await fetch(`${env.WEATHER_URL || 'https://api.met.no/weatherapi/locationforecast/2.0/complete'}?lat=${place[0]}&lon=${place[1]}`, { headers:{ 'user-agent':`StudioFlow/1.0 ${SITE}` }, signal:AbortSignal.timeout(15000) }); if (!answer.ok) throw new Error(answer.status);
    const hours = (await answer.json()).properties.timeseries.map(({ time, data }) => { const six = data.next_6_hours?.details; return [Date.parse(time), Math.round(data.instant.details.air_temperature * 10) / 10, data.next_1_hours?.summary.symbol_code || data.next_6_hours?.summary.symbol_code || '', six?.air_temperature_max ?? null, six?.air_temperature_min ?? null]; });
    // Earlier hours of today are kept, so the day's highest and lowest stay right in the evening.
    if (saved) hours.unshift(...JSON.parse(saved.body).filter(hour => hour[0] < hours[0][0] && hour[0] > now - DAY));
    const until = Date.parse(answer.headers.get('expires')); await keep(env, key, JSON.stringify(hours), Math.min(now + 180 * MINUTE, Math.max(now + 40 * MINUTE, until || 0))); return reply({ hours });
  } catch { return saved && now - saved.expires < DAY ? reply({ hours:JSON.parse(saved.body) }) : fail(502, 'weather'); }
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname.replace(/^\/api\//, '').replace(/^\/|\/$/g, ''), now = Date.now();
    if (request.method === 'OPTIONS') return new Response(null, { status:204, headers:OPEN });
    try {
      const answer = await shared(path, request, env, now); if (answer) { Object.entries(OPEN).forEach(([name, value]) => answer.headers.set(name, value)); return answer; }
      return await account(path, request, env, now);
    } catch (error) { console.error(path, error?.message); return fail(500, 'server'); }
  }
};
