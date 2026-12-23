const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const uid = () => Math.random().toString(36).slice(2, 10);
const FONTS = ['Heebo', 'Assistant', 'Rubik', 'Arial', 'Tahoma'];
const NAMES = { text:'טקסט', image:'תמונה', clock:'שעון', list:'רשימת נתונים', table:'טבלה', tag:'תג', shape:'צורה', circle:'עיגול', line:'קו' };
const BASE = { x:440, y:280, w:400, h:120, text:'', size:40, color:'#ffffff', fill:'#24344d', accent:'#ffd44b', font:'Heebo', bold:false, align:'center' };
const PRESETS = {
  text:{ text:'טקסט חדש', w:480, h:70 }, clock:{ w:460, h:130, size:96, bold:true, color:'#ffd44b', format:'long' },
  list:{ w:380, h:300, size:28, text:'פריט ראשון | 10:00\nפריט שני | 12:30\nפריט שלישי | 18:00' }, table:{ w:620, h:240, size:26, text:'שעה | פעילות | מיקום\n09:00 | פתיחה | אולם\n10:30 | הרצאה | כיתה א' },
  tag:{ w:220, h:64, size:28, text:'חדש', fill:'#12aeea', color:'#06121f', bold:true }, shape:{ w:320, h:200, fill:'#12aeea', radius:24 }, circle:{ w:200, h:200, fill:'#12aeea' },
  line:{ w:480, h:30, size:6, color:'#12aeea' }, image:{ w:480, h:320, fit:'cover', radius:16 }
};
const make = (type, extra = {}) => ({ ...BASE, id:uid(), type, ...PRESETS[type], ...extra });
const TEMPLATES = {
  blank:() => [],
  day:() => [make('text', { text:'היום יום', x:240, y:60, w:800, h:80, size:56, bold:true, color:'#ffd44b' }), make('text', { text:'כאן כותבים את הטקסט של היום.', x:240, y:170, w:800, h:200, size:34 }), make('clock', { x:240, y:450, w:800, h:180, size:128 })],
  times:() => [make('text', { text:'זמני היום', x:140, y:50, w:1000, h:80, size:56, bold:true, color:'#ffd44b' }), make('list', { x:340, y:170, w:600, h:400, size:36, text:'קריאת שמע | 00:00\nחצות | 00:00\nשקיעה | 00:00\nצאת הכוכבים | 00:00' }), make('clock', { x:440, y:590, w:400, h:90, size:60 })],
  notice:() => [make('tag', { text:'הודעה', x:510, y:120, w:260 }), make('text', { text:'כותרת ההודעה', x:140, y:220, w:1000, h:110, size:80, bold:true }), make('text', { text:'כאן כותבים את הפרטים', x:140, y:370, w:1000, h:160, size:38 })]
};
const newScreen = (name, template = 'blank', extra = {}) => ({ id:uid(), name, start:'', end:'', days:[1, 2, 3, 4, 5, 6, 7], seconds:10, bg:'#141c28', bgImage:'', elements:TEMPLATES[template](), ...extra });

let screens = [], active = 0, selected = null, scale = 1, history = [], saveTimer = 0, imageTarget = 'element';
const stage = $('#stage'), wrap = $('#stage-wrap');
const screen = () => screens[active];
const element = () => screen()?.elements.find(item => item.id === selected) || null;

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
function save() {
  $('#save').textContent = 'שומר…'; $('#save').classList.remove('error');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try { await store('readwrite', s => s.put({ version:2, screens }, 'current')); $('#save').textContent = 'נשמר בדפדפן הזה'; }
    catch { $('#save').textContent = 'לא הצלחנו לשמור. כדאי להוריד גיבוי מתפריט הקבצים.'; $('#save').classList.add('error'); }
  }, 300);
}

/* Accepts saved projects, backups, and the list the first version kept in localStorage. */
function normalize(list) {
  if (!Array.isArray(list)) return [];
  const number = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
  const color = (value, fallback) => /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  const picture = value => /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(value || '') ? value : '';
  return list.filter(item => item && typeof item === 'object').map((item, index) => ({
    ...newScreen(String(item.name || `מסך ${index + 1}`).slice(0, 80)),
    start:String(item.start || '').slice(0, 16), end:String(item.end || '').slice(0, 16),
    days:Array.isArray(item.days) ? item.days.map(Number).filter(day => day >= 1 && day <= 7) : [1, 2, 3, 4, 5, 6, 7],
    seconds:Math.min(3600, Math.max(3, number(item.seconds, 10))), bg:color(item.bg, '#141c28'), bgImage:picture(item.bgImage),
    elements:Array.isArray(item.elements) ? item.elements.filter(e => e && NAMES[e.type]).map(e => ({
      ...make(e.type), x:number(e.x, 0), y:number(e.y, 0), w:Math.max(10, number(e.w, 200)), h:Math.max(10, number(e.h, 80)), text:String(e.text ?? '').slice(0, 5000),
      size:Math.min(400, Math.max(1, number(e.size, 40))), color:color(e.color, '#ffffff'), fill:color(e.fill, '#24344d'), accent:color(e.accent, '#ffd44b'),
      font:FONTS.includes(e.font) ? e.font : 'Heebo', bold:Boolean(e.bold), align:['right', 'center', 'left'].includes(e.align) ? e.align : 'center',
      radius:number(e.radius, 0), format:e.format === 'short' ? 'short' : 'long', fit:e.fit === 'contain' ? 'contain' : 'cover', src:picture(e.src)
    })) : TEMPLATES[index === 0 ? 'day' : 'blank']()
  }));
}
async function load() {
  let list = [];
  try { list = normalize((await store('readonly', s => s.get('current')))?.screens); } catch {}
  if (!list.length) { try { list = normalize(JSON.parse(localStorage.getItem('studioflow-screens') || '[]')); } catch {} }
  screens = list.length ? list : [newScreen('מסך ראשי', 'day'), newScreen('לוח זמנים', 'times')];
}

/* ---------- history ---------- */
let lastKey = '', lastTime = 0;
function remember(key = '') {
  // Typing in one field counts as a single step.
  if (key && key === lastKey && Date.now() - lastTime < 1200) { lastTime = Date.now(); return; }
  lastKey = key; lastTime = Date.now();
  history.push(JSON.stringify({ screens, active })); if (history.length > 40) history.shift();
  $('#undo').disabled = false;
}
function undo() {
  const last = history.pop(); if (!last) return;
  ({ screens, active } = JSON.parse(last)); selected = null; lastKey = '';
  $('#undo').disabled = !history.length; renderAll(); save();
}

/* ---------- drawing ---------- */
function renderStage() {
  StudioPlayer.draw(stage, screen());
  markSelected();
}
/* Selection only toggles marks: rebuilding a node under a finger makes the browser drop the touch. */
function markSelected() {
  $$('.el', stage).forEach(node => {
    const on = node.dataset.id === selected;
    if (on === node.classList.contains('selected')) return;
    node.classList.toggle('selected', on);
    if (on) node.append(Object.assign(document.createElement('div'), { className:'handle' })); else $('.handle', node)?.remove();
  });
}
function resize() { scale = StudioPlayer.fit(stage, wrap); }
function renderAll() { active = Math.min(active, screens.length - 1); renderStage(); renderProps(); renderScreens(); }

const field = (label, control) => { const box = document.createElement('div'), name = document.createElement('label'); name.className = 'field-label'; name.textContent = label; control.id ||= `f-${uid()}`; name.htmlFor = control.id; box.append(name, control); return box; };
const input = (type, value, attributes = {}) => Object.assign(document.createElement(type === 'textarea' ? 'textarea' : 'input'), type === 'textarea' ? {} : { type }, attributes, { value });
const select = (options, value) => { const node = document.createElement('select'); options.forEach(([key, label]) => node.add(new Option(label, key, false, key === value))); return node; };
const button = (label, action, className = '') => { const node = document.createElement('button'); node.type = 'button'; node.textContent = label; node.className = className; node.onclick = action; return node; };
const row = (...nodes) => { const node = document.createElement('div'); node.className = `row${nodes.length === 3 ? ' three' : ''}`; node.append(...nodes); return node; };
const heading = (text, level = 'h3') => Object.assign(document.createElement(level), { textContent:text });

function bind(control, target, key, convert = value => value) {
  control.oninput = () => {
    const value = convert(control.value);
    if (typeof value === 'number' && !Number.isFinite(value)) return;
    remember(`${target.id}-${key}`); target[key] = value; renderStage(); save();
  };
  return control;
}

function renderProps() {
  const panel = $('#props'), item = element(), page = screen();
  panel.replaceChildren();
  if (!item) {
    panel.append(heading('הגדרות המסך', 'h2'), field('צבע רקע', bind(input('color', page.bg), page, 'bg')),
      button(page.bgImage ? 'החלפת תמונת רקע' : 'תמונת רקע', () => pickImage('background'), 'wide'));
    if (page.bgImage) panel.append(button('הסרת תמונת הרקע', () => change(() => { page.bgImage = ''; }), 'wide'));
    panel.append(Object.assign(document.createElement('p'), { className:'hint', textContent:page.elements.length ? 'לחצו על רכיב במסך כדי לערוך אותו.' : 'המסך ריק. הוסיפו טקסט, תמונה או שעון מהסרגל למעלה.' }));
    return;
  }
  panel.append(heading(NAMES[item.type], 'h2'));
  const has = (...types) => types.includes(item.type);
  if (has('text', 'tag', 'list', 'table')) {
    panel.append(field('תוכן', bind(input('textarea', item.text, { rows:has('text', 'tag') ? 3 : 6 }), item, 'text')));
    if (has('list')) panel.append(Object.assign(document.createElement('p'), { className:'hint', textContent:'שורה לכל פריט. הסימן | מפריד בין השם לערך.' }));
    if (has('table')) panel.append(Object.assign(document.createElement('p'), { className:'hint', textContent:'השורה הראשונה היא הכותרות. הסימן | מפריד בין עמודות.' }));
  }
  if (has('clock')) panel.append(field('תצוגת שעה', bind(select([['long', 'שעות, דקות ושניות'], ['short', 'שעות ודקות']], item.format), item, 'format')));
  if (has('image')) panel.append(button('החלפת תמונה', () => pickImage('replace'), 'wide'), field('התאמה למסגרת', bind(select([['cover', 'ממלאת את המסגרת'], ['contain', 'נראית במלואה']], item.fit), item, 'fit')));
  if (has('text', 'clock', 'tag', 'list', 'table')) {
    panel.append(row(field('גודל טקסט', bind(input('number', item.size, { min:8, max:400 }), item, 'size', value => Math.min(400, Math.max(8, Number(value) || NaN)))), field('צבע טקסט', bind(input('color', item.color), item, 'color'))));
    panel.append(field('גופן', bind(select(FONTS.map(name => [name, name]), item.font), item, 'font')));
    const bold = button('מודגש', () => change(() => { item.bold = !item.bold; }), 'wide'); bold.setAttribute('aria-pressed', item.bold); panel.append(bold);
    if (!has('tag')) panel.append(field('יישור', bind(select([['right', 'ימין'], ['center', 'מרכז'], ['left', 'שמאל']], item.align), item, 'align')));
  }
  if (has('line')) panel.append(row(field('עובי', bind(input('number', item.size, { min:1, max:60 }), item, 'size', value => Math.min(60, Math.max(1, Number(value) || NaN)))), field('צבע', bind(input('color', item.color), item, 'color'))));
  if (has('tag', 'shape', 'circle', 'list', 'table')) panel.append(field('צבע מילוי', bind(input('color', item.fill), item, 'fill')));
  if (has('list', 'table')) panel.append(field('צבע הדגשה', bind(input('color', item.accent), item, 'accent')));
  if (has('shape', 'image')) panel.append(field('עיגול פינות', bind(input('range', item.radius, { min:0, max:160 }), item, 'radius', Number)));
  panel.append(heading('מיקום'));
  panel.append(button('מרכוז לרוחב המסך', () => change(() => { item.x = Math.round((StudioPlayer.WIDTH - item.w) / 2); }), 'wide'));
  panel.append(row(button('הבאה לחזית', () => reorder(1), 'wide'), button('שליחה לרקע', () => reorder(-1), 'wide')), row(button('שכפול', duplicate, 'wide'), button('מחיקה', remove, 'wide danger')));
}

function change(action) { remember(); action(); renderAll(); save(); }
const reorder = direction => change(() => { const list = screen().elements, item = element(); list.splice(list.indexOf(item), 1); direction > 0 ? list.push(item) : list.unshift(item); });
function duplicate() { const item = element(); if (item) change(() => { const copy = { ...item, id:uid(), x:item.x + 30, y:item.y + 30 }; screen().elements.push(copy); selected = copy.id; }); }
function remove() { if (element()) change(() => { screen().elements = screen().elements.filter(item => item.id !== selected); selected = null; }); }
function add(type, extra = {}) { change(() => { const item = make(type, extra); item.x = extra.x ?? Math.round((StudioPlayer.WIDTH - item.w) / 2); item.y = extra.y ?? Math.round((StudioPlayer.HEIGHT - item.h) / 2); screen().elements.push(item); selected = item.id; }); setTab('design'); }

function renderScreens() {
  $('#screens').replaceChildren(...screens.map((page, index) => {
    const card = document.createElement('div'); card.className = `screen${index === active ? ' active' : ''}`;
    const live = StudioPlayer.isOnAir(page), head = button('', () => { active = index; selected = null; renderAll(); }, 'screen-head');
    head.setAttribute('aria-expanded', index === active);
    head.append(Object.assign(document.createElement('strong'), { textContent:page.name }), Object.assign(document.createElement('span'), { className:live ? 'live' : 'off', textContent:live ? '● פעיל עכשיו' : 'לא פעיל כעת' }));
    card.append(head);
    if (index !== active) return card;
    const body = document.createElement('div'); body.className = 'screen-body';
    const name = input('text', page.name, { maxLength:80 }); name.oninput = () => { remember(`${page.id}-name`); page.name = name.value; $('strong', head).textContent = name.value; save(); };
    const seconds = input('number', page.seconds, { min:3, max:3600 }); seconds.onchange = () => { remember(); page.seconds = Math.min(3600, Math.max(3, Number(seconds.value) || 10)); seconds.value = page.seconds; save(); };
    const time = key => { const node = input('datetime-local', page[key]); node.onchange = () => { change(() => { page[key] = node.value; }); if (page.start && page.end && page.end <= page.start) toast('שעת הסיום מוקדמת משעת ההתחלה, ולכן המסך לא יוצג'); }; return node; };
    const days = document.createElement('div'); days.className = 'days'; days.setAttribute('role', 'group'); days.setAttribute('aria-label', 'ימים פעילים');
    ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'].forEach((label, i) => { const day = i + 1, node = button('אבגדהוש'[i], () => change(() => { page.days = page.days.includes(day) ? page.days.filter(x => x !== day) : [...page.days, day].sort(); })); node.setAttribute('aria-label', label); node.setAttribute('aria-pressed', page.days.includes(day)); days.append(node); });
    body.append(field('שם', name), Object.assign(document.createElement('span'), { className:'field-label', textContent:'ימים פעילים' }), days, field('מתחיל ב־ (לא חובה)', time('start')), field('נגמר ב־ (לא חובה)', time('end')), field('שניות על המסך', seconds));
    const up = button('למעלה', () => change(() => { [screens[index - 1], screens[index]] = [screens[index], screens[index - 1]]; active -= 1; }), 'wide'); up.disabled = !index;
    const erase = button('מחיקה', () => change(() => { screens.splice(index, 1); active = Math.max(0, index - 1); selected = null; toast('המסך נמחק. אפשר להחזיר עם ↶'); }), 'wide danger'); erase.disabled = screens.length === 1;
    body.append(row(up, button('שכפול', () => change(() => { const copy = structuredClone(page); copy.id = uid(); copy.name += ' - עותק'; copy.elements.forEach(item => { item.id = uid(); }); screens.splice(index + 1, 0, copy); active = index + 1; selected = null; }), 'wide'), erase));
    card.append(body); return card;
  }));
}

/* ---------- pointer and keyboard ---------- */
stage.addEventListener('pointerdown', event => {
  const node = event.target.closest('.el');
  const next = node?.dataset.id || null;
  if (next !== selected) { selected = next; markSelected(); renderProps(); }
  const item = element(); if (!item) return;
  event.preventDefault(); document.activeElement?.blur?.();
  const resizing = event.target.classList.contains('handle'), from = { px:event.clientX, py:event.clientY, x:item.x, y:item.y, w:item.w, h:item.h }, before = JSON.stringify({ screens, active });
  let moved = false;
  const move = e => {
    const dx = (e.clientX - from.px) / scale, dy = (e.clientY - from.py) / scale;
    if (!moved && Math.hypot(dx, dy) < 4) return;
    moved = true;
    if (resizing) { item.w = Math.max(20, Math.round(from.w + dx)); item.h = Math.max(16, Math.round(from.h + dy)); if (item.type === 'circle') item.h = item.w; }
    else {
      item.x = Math.round(from.x + dx); item.y = Math.round(from.y + dy);
      const midX = Math.abs(item.x + item.w / 2 - 640) < 10, midY = Math.abs(item.y + item.h / 2 - 360) < 10;
      if (midX) item.x = Math.round(640 - item.w / 2); if (midY) item.y = Math.round(360 - item.h / 2);
      $('.guide.v').hidden = !midX; $('.guide.h').hidden = !midY;
      // Keep part of the element inside so it can always be grabbed again.
      item.x = Math.min(1240, Math.max(40 - item.w, item.x)); item.y = Math.min(690, Math.max(30 - item.h, item.y));
    }
    Object.assign(node.style, { left:`${item.x}px`, top:`${item.y}px`, width:`${item.w}px`, height:`${item.h}px` });
  };
  const up = () => {
    removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    $$('.guide').forEach(guide => { guide.hidden = true; });
    if (moved) { history.push(before); lastKey = ''; $('#undo').disabled = false; if (item.type === 'line' && resizing) renderStage(); save(); }
  };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
});
stage.addEventListener('dblclick', () => $('#props textarea')?.focus());
addEventListener('keydown', event => {
  if (!$('#player').hidden) { if (event.key === 'Escape') stopShow(); return; }
  if (event.key === 'Escape') { closeMenu(); return; }
  if (event.target.matches('input,textarea,select')) return;
  if ((event.ctrlKey || event.metaKey) && event.code === 'KeyZ') { event.preventDefault(); undo(); return; }
  const item = element(); if (!item) return;
  if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); remove(); return; }
  if ((event.ctrlKey || event.metaKey) && event.code === 'KeyD') { event.preventDefault(); duplicate(); return; }
  const step = { ArrowLeft:[-1, 0], ArrowRight:[1, 0], ArrowUp:[0, -1], ArrowDown:[0, 1] }[event.key];
  if (step) { event.preventDefault(); remember(`${item.id}-move`); item.x += step[0] * (event.shiftKey ? 20 : 2); item.y += step[1] * (event.shiftKey ? 20 : 2); renderStage(); save(); }
});

/* ---------- images ---------- */
function pickImage(target) { imageTarget = target; $('#image-file').value = ''; $('#image-file').click(); }
async function shrink(file) {
  const bitmap = await createImageBitmap(file), ratio = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height)), canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * ratio); canvas.height = Math.round(bitmap.height * ratio);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return { src:/png|webp|gif/.test(file.type) ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', .85), ratio:canvas.width / canvas.height };
}
$('#image-file').onchange = async event => {
  const file = event.target.files[0]; if (!file) return;
  try {
    const { src, ratio } = await shrink(file);
    if (imageTarget === 'background') change(() => { screen().bgImage = src; });
    else if (imageTarget === 'replace' && element()) change(() => { element().src = src; });
    else { const w = Math.round(Math.min(640, 440 * ratio)); add('image', { src, w, h:Math.round(w / ratio) }); }
  } catch { toast('לא הצלחנו לפתוח את התמונה. נסו קובץ JPG או PNG.'); }
};

/* ---------- presentation and files ---------- */
let stopPlayer = null, wakeLock = null;
async function startShow() {
  const player = $('#player'); player.hidden = false;
  stopPlayer = StudioPlayer.play($('.player-stage'), player, () => screens);
  $('#exit').focus({ preventScroll:true });
  try { await player.requestFullscreen?.(); } catch {}
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch {}
}
function stopShow() {
  stopPlayer?.(); stopPlayer = null; wakeLock?.release?.(); wakeLock = null; $('#player').hidden = true;
  if (document.fullscreenElement) document.exitFullscreen();
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && stopPlayer) stopShow(); });
function download(name, text, type) { const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([text], { type })); link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 2000); }
async function fontCss() {
  const used = [...new Set(['Heebo', ...screens.flatMap(page => page.elements.map(item => item.font))])].filter(name => ['Heebo', 'Assistant', 'Rubik'].includes(name));
  const parts = await Promise.all(used.flatMap(name => [['he', 'U+0590-05FF,U+200C-2010,U+20AA,U+FB1D-FB4F'], ['la', 'U+0000-00FF,U+2000-200B,U+2011-206F,U+20AC']].map(async ([subset, range]) => {
    try {
      const bytes = new Uint8Array(await (await fetch(`fonts/${name.toLowerCase()}-${subset}.woff2`)).arrayBuffer());
      let text = ''; bytes.forEach(byte => { text += String.fromCharCode(byte); });
      return `@font-face{font-family:"${name}";font-weight:200 900;src:url(data:font/woff2;base64,${btoa(text)}) format("woff2");unicode-range:${range}}`;
    } catch { return ''; }
  })));
  return parts.join('\n');
}
async function exportHtml() {
  const code = await (await fetch('player.js')).text(), data = JSON.stringify(screens).replace(/</g, '\\u003c');
  download('studioflow-presentation.html', `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>StudioFlow</title><style>${await fontCss()}
html,body{margin:0;height:100%;background:#000;overflow:hidden}#stage{position:absolute;left:0;top:0;width:1280px;height:720px;transform-origin:0 0;overflow:hidden}</style></head><body><div id="stage"></div><script>${code}
StudioPlayer.play(document.getElementById('stage'),document.documentElement,()=>SCREENS);<\/script></body></html>`.replace('StudioPlayer.play(document', () => `const SCREENS=${data};\nStudioPlayer.play(document`), 'text/html');
  toast('המצגת ירדה. פותחים אותה בדפדפן של מסך התצוגה.');
}
$('#json-file').onchange = async event => {
  const file = event.target.files[0]; if (!file) return;
  try { const list = normalize(JSON.parse(await file.text()).screens); if (!list.length) throw new Error(); change(() => { screens = list; active = 0; selected = null; }); toast('הגיבוי נפתח. אפשר לחזור אחורה עם ↶'); }
  catch { toast('הקובץ הזה אינו גיבוי של StudioFlow'); }
};
function toast(text) { const node = $('#toast'); node.textContent = text; node.classList.add('show'); clearTimeout(node.timer); node.timer = setTimeout(() => node.classList.remove('show'), 3200); }
function closeMenu() { $('#files-menu').hidden = true; $('#files').setAttribute('aria-expanded', 'false'); }
function setTab(name) { $('.app').dataset.tab = name; $$('.tabs button').forEach(node => node.setAttribute('aria-current', node.dataset.tab === name)); }

$$('[data-add]').forEach(node => { node.onclick = () => node.dataset.add === 'image' ? pickImage('element') : add(node.dataset.add); });
$$('.tabs button').forEach(node => { node.onclick = () => setTab(node.dataset.tab); });
$('#undo').onclick = undo;
$('#present').onclick = startShow; $('#exit').onclick = stopShow;
$('#files').onclick = event => { event.stopPropagation(); const open = $('#files-menu').hidden; $('#files-menu').hidden = !open; $('#files').setAttribute('aria-expanded', open); };
document.addEventListener('click', closeMenu);
$('#export-html').onclick = () => exportHtml().catch(() => toast('הייצוא נכשל. נסו שוב.'));
$('#export-json').onclick = () => download('studioflow-backup.json', JSON.stringify({ version:2, screens }), 'application/json');
$('#import-json').onclick = () => { $('#json-file').value = ''; $('#json-file').click(); };
$('#new-screen').onclick = () => { const template = $('#template'); change(() => { screens.push(newScreen(template.value === 'blank' ? 'מסך חדש' : template.selectedOptions[0].text, template.value)); active = screens.length - 1; selected = null; }); };

load().then(() => { renderAll(); resize(); new ResizeObserver(resize).observe(wrap); setInterval(() => StudioPlayer.tick(stage), 500); });
