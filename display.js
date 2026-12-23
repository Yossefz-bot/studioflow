/* The page a television stays on. It shows a pairing code once, then follows the project it was linked to, also when the connection drops. */
let saved = {}, screens = [], playing = false, stopFollow = () => {}, source = null;
const keep = () => store('readwrite', s => s.put(saved, 'display')).catch(() => {});
function show() {
  screens = normalize(saved.project.screens); const settings = normalizeSettings(saved.project.settings);
  StudioPlayer.configure(settings); StudioFeeds.follow(settings); $('#pairing').hidden = true;
  if (settings.source !== source) { source = settings.source; stopFollow(); stopFollow = StudioPlayer.follow(source); }
  if (!playing) { playing = true; StudioPlayer.play($('#stage'), $('#player'), () => screens); }
}
function pairing(note = '') { $('#pairing').hidden = false; $('#where').textContent = ` ${location.host}/manage.html `; $('#code').textContent = saved.code ? saved.code.replace(/(...)(...)/, '$1 $2') : '······'; $('#note').textContent = note; }
async function step() {
  if (!saved.token) {
    const answer = await StudioFeeds.get('pair', { method:'POST' }); if (!answer.ok) throw new Error('pair');
    const { code, token } = await answer.json(); saved = { code, token }; await keep(); pairing(); return 3000;
  }
  const answer = await StudioFeeds.get(`display?v=${saved.version || 0}`, { headers:{ authorization:`Bearer ${saved.token}` }, cache:'no-store' });
  if (answer.status === 401) { // unlinked from the management page, or an old code
    const linked = Boolean(saved.project); saved = {}; await keep(); if (linked) { location.reload(); return 60000; } return 0;
  }
  if (!answer.ok) throw new Error('display');
  const data = await answer.json();
  if (data.state === 'waiting') { pairing(); return 3000; }
  if (data.state === 'empty') { pairing('המסך חובר. עוד אין מסכים שמורים בחשבון.'); return 5000; }
  if (data.project) { const project = await StudioCloud.unpack(data.project, path => StudioFeeds.get(path)); saved = { token:saved.token, version:data.version, project }; await keep(); show(); }
  return 10000;
}
async function run() {
  let wait = 15000;
  try { wait = await step(); } catch { if (!saved.project) pairing('אין חיבור לשרת. מנסים שוב…'); }
  setTimeout(run, wait);
}
const awake = async () => { try { await navigator.wakeLock?.request('screen'); } catch {} };
document.addEventListener('visibilitychange', () => { if (!document.hidden) awake(); });
document.addEventListener('click', () => { document.documentElement.requestFullscreen?.().catch(() => {}); awake(); });
/* Once a night the page opens again, to receive a newer version of the player. */
const opened = Date.now();
setInterval(async () => { if (new Date().getHours() === 3 && Date.now() - opened > 7200000) try { if ((await fetch('display.html', { cache:'no-store' })).ok) location.reload(); } catch {} }, 600000);
store('readonly', s => s.get('display')).then(value => { saved = value || {}; if (saved.project) show(); }).catch(() => {}).finally(() => { awake(); run(); });
navigator.serviceWorker?.register('sw.js').catch(() => {});
