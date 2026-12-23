/* Shared by the editor and the management page: templates, storage and safe loading. */
const uid = () => Math.random().toString(36).slice(2, 10);
const FONT_FILES = { Heebo:'heebo', Assistant:'assistant', Rubik:'rubik', 'Secular One':'secular-one', 'Varela Round':'varela-round', 'Suez One':'suez-one', Alef:'alef', 'Frank Ruhl Libre':'frank-ruhl-libre' };
const FONTS = [...Object.keys(FONT_FILES), 'Arial', 'Tahoma'];
const NAMES = { text:'טקסט', image:'תמונה', clock:'שעון', list:'רשימת נתונים', table:'טבלה', tag:'תג', shape:'צורה', circle:'עיגול', line:'קו' };
const BASE = { x:440, y:280, w:400, h:120, text:'', size:40, color:'#ffffff', fill:'#24344d', accent:'#ffd44b', font:'Heebo', bold:false, align:'center', opacity:100, line:1.35, spacing:0, padding:0, scroll:'none', valign:'' };
const PRESETS = {
  text:{ text:'טקסט חדש', w:480, h:70, opacity:0, fit:true }, clock:{ w:460, h:130, size:96, bold:true, color:'#ffd44b', format:'long' },
  list:{ w:380, h:300, size:28, fit:true, text:'פריט ראשון | 10:00\nפריט שני | 12:30\nפריט שלישי | 18:00' }, table:{ w:620, h:240, size:26, fit:true, text:'שעה | פעילות | מיקום\n09:00 | פתיחה | אולם\n10:30 | הרצאה | כיתה א' },
  tag:{ w:220, h:64, size:28, text:'חדש', fill:'#12aeea', color:'#06121f', bold:true }, shape:{ w:320, h:200, fill:'#12aeea', radius:24 }, circle:{ w:200, h:200, fill:'#12aeea' },
  line:{ w:480, h:30, size:6, color:'#12aeea' }, image:{ w:480, h:320, cover:'cover', radius:16 }
};
const make = (type, extra = {}) => ({ ...BASE, id:uid(), type, ...PRESETS[type], ...extra });
const BOARD = { ink:'#f7f1e3', gold:'#f3c677', card:'#ffffff' };
const heading2 = (text, x, y, w) => make('text', { text, x, y, w, h:40, size:26, bold:true, color:BOARD.gold });
const PLACED = ['הנץ החמה', 'סוף זמן קריאת שמע', 'סוף זמן תפילה', 'חצות היום', 'מנחה גדולה', 'שקיעה', 'צאת הכוכבים', 'כניסת שבת', 'צאת שבת'];
/* One element per time, ready to be dragged to its place on the background. */
const separateTimes = (named, area, hidden = []) => {
  const names = PLACED.filter(name => !hidden.includes(name)), step = area.h / names.length;
  return names.map((name, index) => make('text', { text:named ? `${name} {${name}}` : `{${name}}`, title:name, x:area.x, y:Math.round(area.y + index * step), w:area.w, h:Math.round(Math.min(64, step)), size:named ? 30 : 40, bold:true, valign:'middle' }));
};
/* A new element for one live value, in the shape that suits it. */
const fieldItem = (name, value) => name === 'היום יום' ? make('text', { text:'{היום יום}', title:name, x:240, y:170, w:800, h:400, size:36, line:1.5, align:'right', valign:'middle', fill:'#000000', opacity:45, radius:18, padding:28 }) : String(value || '').includes('\n') || name === 'תחזית לימים הבאים' ? make('list', { text:`{${name}}`, title:name, x:390, y:180, w:500, h:name === 'תחזית לימים הבאים' ? 190 : 360 }) : make('text', { text:`{${name}}`, title:name, x:400, y:325 });
const TEMPLATES = {
  blank:() => [],
  board:() => [
    make('shape', { x:0, y:0, w:1280, h:92, fill:'#000000', opacity:32, radius:0 }), make('text', { text:'{תאריך עברי}', x:850, y:20, w:400, h:54, size:36, bold:true, color:BOARD.gold, align:'right', valign:'middle' }),
    make('text', { text:'{יום בשבוע} · פרשת {פרשת השבוע}', x:380, y:20, w:450, h:54, size:30, color:BOARD.ink, valign:'middle' }), make('text', { text:'{תאריך לועזי} · {מזג אוויר}', x:30, y:20, w:300, h:54, size:28, color:BOARD.ink, align:'left', valign:'middle' }),
    heading2('זמני היום ב{עיר}', 850, 112, 400), make('list', { text:'{לוח זמנים מלא}', x:850, y:162, w:400, h:440, size:27, color:BOARD.ink, accent:BOARD.gold, fill:'#000000', opacity:52 }),
    make('clock', { x:380, y:150, w:450, h:170, size:124, color:BOARD.ink, format:'short' }), make('text', { text:'שעון 770: {שעון 770}', x:380, y:310, w:450, h:44, size:26, color:BOARD.gold }),
    make('text', { text:'{גבורות}\n{ברכת השנים}', x:400, y:384, w:410, h:100, size:28, color:BOARD.ink, fill:'#000000', opacity:52, radius:16, padding:10, valign:'middle' }), make('text', { text:'כניסת שבת {כניסת שבת}\nצאת שבת {צאת שבת}', x:380, y:506, w:450, h:90, size:27, color:BOARD.ink, valign:'middle' }),
    heading2('לימוד יומי', 30, 112, 330), make('text', { text:'חומש: {חומש יומי}\nתהילים: {תהילים יומי}\nתניא: {תניא יומי}\n\nרמב״ם, פרק אחד: {רמב״ם פרק אחד}\n\nשלושה פרקים: {רמב״ם שלושה פרקים}\n\nספר המצוות: {ספר המצוות}', x:30, y:162, w:330, h:440, size:24, line:1.3, color:BOARD.ink, fill:'#000000', opacity:52, radius:16, padding:16, align:'right' }),
    make('shape', { x:0, y:630, w:1280, h:90, fill:'#000000', opacity:32, radius:0 }), make('text', { text:'{הודעה}', x:60, y:645, w:1160, h:60, size:32, color:BOARD.gold, valign:'middle' })
  ],
  times:() => [make('text', { text:'זמני היום ב{עיר}', x:140, y:40, w:1000, h:80, size:54, bold:true, color:BOARD.gold }), make('text', { text:'{יום בשבוע}, {תאריך עברי}', x:140, y:118, w:1000, h:50, size:32 }), make('list', { x:290, y:190, w:700, h:390, size:36, text:'{לוח זמנים מלא}', accent:BOARD.gold, fill:'#000000', opacity:52 }), make('clock', { x:440, y:600, w:400, h:90, size:64, format:'short' })],
  free:() => [make('text', { text:'{תאריך עברי}', title:'תאריך עברי', x:390, y:40, w:500, h:60, size:40, bold:true, color:BOARD.gold }), make('clock', { x:440, y:110, w:400, h:110, size:88, format:'short' }), ...separateTimes(true, { x:390, y:240, w:500, h:440 })],
  study:() => [make('text', { text:'הלימוד היומי', x:140, y:46, w:1000, h:80, size:54, bold:true, color:BOARD.gold }), make('text', { text:'{תאריך עברי}', x:140, y:124, w:1000, h:50, size:32 }), make('list', { x:140, y:200, w:1000, h:460, size:32, text:'חומש | {חומש יומי}\nתהילים | {תהילים יומי}\nתניא | {תניא יומי}\nרמב״ם, פרק אחד | {רמב״ם פרק אחד}\nרמב״ם, שלושה פרקים | {רמב״ם שלושה פרקים}\nספר המצוות | {ספר המצוות}', accent:'#ffffff', color:BOARD.gold, fill:'#000000', opacity:52 })],
  hayom:() => [make('text', { text:'היום יום', x:140, y:46, w:1000, h:80, size:54, bold:true, color:BOARD.gold }), make('text', { text:'{יום בשבוע}, {תאריך עברי}', x:140, y:124, w:1000, h:50, size:32 }), make('text', { text:'{היום יום}', title:'היום יום', x:120, y:200, w:1040, h:460, size:40, line:1.5, align:'right', valign:'middle', fill:'#000000', opacity:52, radius:20, padding:32 })],
  weather:() => [make('text', { text:'מזג האוויר ב{עיר}', x:140, y:46, w:1000, h:80, size:54, bold:true, color:BOARD.gold }), make('text', { text:'{סמל מזג אוויר}', x:690, y:150, w:250, h:190, size:140, valign:'middle' }), make('text', { text:'{טמפרטורה}', x:340, y:150, w:330, h:190, size:150, bold:true, valign:'middle' }), make('text', { text:'היום: {תחזית היום}', x:240, y:350, w:800, h:56, size:34, valign:'middle' }), make('list', { text:'{תחזית לימים הבאים}', x:290, y:430, w:700, h:200, size:34, accent:BOARD.gold, fill:'#000000', opacity:52 }), make('text', { text:'נתונים: MET Norway', x:440, y:668, w:400, h:30, size:18, color:'#c8d2dc' })],
  events:() => [make('text', { text:'לוח אירועים להיום', x:140, y:46, w:1000, h:80, size:54, bold:true, color:BOARD.gold }), make('list', { x:240, y:160, w:800, h:380, size:36, text:'{לוח אירועים}', accent:BOARD.gold, fill:'#000000', opacity:52 }), make('text', { text:'הבא בתור: {האירוע הבא}, עוד {זמן עד האירוע הבא}', x:140, y:580, w:1000, h:80, size:36, valign:'middle' })],
  notice:() => [make('tag', { text:'הודעה', x:510, y:120, w:260 }), make('text', { text:'כותרת ההודעה', x:140, y:220, w:1000, h:110, size:80, bold:true }), make('text', { text:'כאן כותבים את הפרטים', x:140, y:370, w:1000, h:160, size:38 })]
};
const newScreen = (name, template = 'blank', extra = {}) => ({ id:uid(), name, start:'', end:'', days:[1, 2, 3, 4, 5, 6, 7], seconds:10, bg:template === 'blank' || template === 'notice' ? '#141c28' : '#10332f', bgImage:'', auto:template !== 'blank' && template !== 'notice', off:false, elements:TEMPLATES[template](), ...extra });

/* ---------- storage ---------- */
const database = new Promise(resolve => {
  try {
    const request = indexedDB.open('studioflow', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('project');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  } catch { resolve(null); }
});
async function store(mode, run) {
  const db = await database;
  if (!db) throw new Error('no storage');
  return new Promise((resolve, reject) => { const t = db.transaction('project', mode), r = run(t.objectStore('project')); t.oncomplete = () => resolve(r.result); t.onerror = t.onabort = () => reject(t.error); });
}
/* Accepts saved projects, backups, and the list the first version kept in localStorage. */
const picture = value => /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(value || '') ? value : '';
function normalize(list) {
  if (!Array.isArray(list)) return [];
  const number = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
  const color = (value, fallback) => /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  return list.filter(item => item && typeof item === 'object').map((item, index) => ({
    ...newScreen(String(item.name || `מסך ${index + 1}`).slice(0, 80)),
    start:String(item.start || '').slice(0, 16), end:String(item.end || '').slice(0, 16),
    days:Array.isArray(item.days) ? item.days.map(Number).filter(day => day >= 1 && day <= 7) : [1, 2, 3, 4, 5, 6, 7],
    seconds:Math.min(3600, Math.max(3, number(item.seconds, 10))), bg:color(item.bg, '#141c28'), bgImage:picture(item.bgImage), auto:item.auto === true, off:item.off === true,
    elements:Array.isArray(item.elements) ? item.elements.filter(e => e && NAMES[e.type]).map(e => ({
      ...make(e.type), title:String(e.title || '').slice(0, 60), x:number(e.x, 0), y:number(e.y, 0), w:Math.max(10, number(e.w, 200)), h:Math.max(10, number(e.h, 80)), text:String(e.text ?? '').slice(0, 5000),
      size:Math.min(400, Math.max(1, number(e.size, 40))), opacity:Math.min(100, Math.max(0, number(e.opacity, e.type === 'text' ? 0 : 100))), line:Math.min(3, Math.max(.8, number(e.line, 1.35))), spacing:Math.min(40, Math.max(-5, number(e.spacing, 0))), padding:Math.min(120, Math.max(0, number(e.padding, 0))),
      valign:['top', 'middle', 'bottom'].includes(e.valign) ? e.valign : '', scroll:['up', 'down', 'pingpong'].includes(e.scroll) ? e.scroll : 'none', color:color(e.color, '#ffffff'), fill:color(e.fill, '#24344d'), accent:color(e.accent, '#ffd44b'),
      font:FONTS.includes(e.font) ? e.font : 'Heebo', bold:Boolean(e.bold), align:['right', 'center', 'left'].includes(e.align) ? e.align : 'center',
      radius:number(e.radius, 0), format:e.format === 'short' ? 'short' : 'long', cover:(e.cover || e.fit) === 'contain' ? 'contain' : 'cover', fit:e.fit === true, src:picture(e.src)
    })) : TEMPLATES[index === 0 ? 'board' : 'blank']()
  }));
}
function normalizeSettings(value) {
  const base = StudioLive.DEFAULTS, given = value && typeof value === 'object' ? value : {}, known = StudioLive.CITIES.find(city => city.name === given.city), number = (item, min, max, fallback) => Number.isFinite(Number(item)) && item !== '' && item !== null ? Math.min(max, Math.max(min, Number(item))) : fallback;
  let tz = String(given.tz || base.tz); try { new Intl.DateTimeFormat('en', { timeZone:tz }); } catch { tz = base.tz; }
  return {
    city:String(given.city || base.city).slice(0, 60), lat:known ? known.lat : number(given.lat, -65, 65, base.lat), lon:known ? known.lon : number(given.lon, -180, 180, base.lon), elevation:known ? known.elevation : number(given.elevation, 0, 5000, 0), tz:known ? known.tz : tz, israel:known ? known.israel : given.israel !== false,
    useElevation:given.useElevation !== false, nightDate:given.nightDate !== false, candles:number(given.candles, 0, 90, known?.candles ?? base.candles), method:['chabad', 'gra', 'mga'].includes(given.method) ? given.method : base.method,
    fields:(Array.isArray(given.fields) ? given.fields : []).filter(Array.isArray).slice(0, 60).map(([name, text]) => [String(name ?? '').replace(/[{}\n]/g, '').slice(0, 40), String(text ?? '').slice(0, 1000)]),
    events:(Array.isArray(given.events) ? given.events : []).filter(e => e && typeof e === 'object').slice(0, 60).map(e => ({ title:String(e.title ?? '').slice(0, 120), time:/^\d\d:\d\d$/.test(e.time) ? e.time : '' })),
    message:String(given.message ?? base.message).slice(0, 1000),
    hidden:(Array.isArray(given.hidden) ? given.hidden : []).filter(name => typeof name === 'string').slice(0, 100),
    dates:(Array.isArray(given.dates) ? given.dates : []).filter(d => d && StudioLive.MONTHS[d.month] && d.day >= 1 && d.day <= 30).slice(0, 40).map(d => ({ id:String(d.id || uid()).slice(0, 20), name:String(d.name ?? '').slice(0, 60), day:Math.trunc(d.day), month:d.month, src:picture(d.src) })),
    backgrounds:{ main:picture(given.backgrounds?.main), own:Object.fromEntries(Object.keys(StudioLive.OCCASIONS).map(key => [key, picture(given.backgrounds?.own?.[key])]).filter(([, value]) => value)) },
    source:/^https:\/\//i.test(given.source || '') ? String(given.source).slice(0, 500) : ''
  };
}

/* ---------- shared helpers ---------- */
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const field = (label, control) => { const box = document.createElement('div'), name = document.createElement('label'); name.className = 'field-label'; name.textContent = label; control.id ||= `f-${uid()}`; name.htmlFor = control.id; box.append(name, control); return box; };
const input = (type, value, attributes = {}) => Object.assign(document.createElement(type === 'textarea' ? 'textarea' : 'input'), type === 'textarea' ? {} : { type }, attributes, { value });
const select = (options, value) => { const node = document.createElement('select'); options.forEach(([key, label]) => node.add(new Option(label, key, false, key === value))); return node; };
const button = (label, action, className = '') => { const node = document.createElement('button'); node.type = 'button'; node.textContent = label; node.className = className; node.onclick = action; return node; };
const row = (...nodes) => { const node = document.createElement('div'); node.className = `row${nodes.length === 3 ? ' three' : ''}`; node.append(...nodes); return node; };
const heading = (text, level = 'h3') => Object.assign(document.createElement(level), { textContent:text });

function toast(text) { const node = $('#toast'); node.textContent = text; node.classList.add('show'); clearTimeout(node.timer); node.timer = setTimeout(() => node.classList.remove('show'), 3200); }

async function readProject() {
  let list = [], settings = normalizeSettings();
  try { const saved = await store('readonly', s => s.get('current')); list = normalize(saved?.screens); settings = normalizeSettings(saved?.settings); } catch {}
  if (!list.length) { try { list = normalize(JSON.parse(localStorage.getItem('studioflow-screens') || '[]')); } catch {} }
  return { screens:list.length ? list : [newScreen('לוח היום', 'board'), newScreen('הלימוד היומי', 'study'), newScreen('היום יום', 'hayom')], settings };
}
/* Open windows on this computer (editor, management, display) update each other. */
const channel = 'BroadcastChannel' in window ? new BroadcastChannel('studioflow') : null;
const writeProject = project => StudioCloud.save(project);
async function shrinkPicture(file, limit = 1920) {
  const bitmap = await createImageBitmap(file), ratio = Math.min(1, limit / Math.max(bitmap.width, bitmap.height)), canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * ratio); canvas.height = Math.round(bitmap.height * ratio);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const small = canvas.toDataURL('image/webp', .88); if (small.startsWith('data:image/webp')) return { src:small, ratio:canvas.width / canvas.height };
  return { src:/png|webp|gif/.test(file.type) ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', .86), ratio:canvas.width / canvas.height };
}
