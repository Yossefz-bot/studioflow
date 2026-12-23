let settings = { ...StudioLive.DEFAULTS }, stopSource = () => {}, screens = [], active = 0, selected = null, scale = 1, history = [], saveTimer = 0, imageTarget = 'element';
const stage = $('#stage'), wrap = $('#stage-wrap');
const screen = () => screens[active];
const element = () => screen()?.elements.find(item => item.id === selected) || null;

/* ---------- storage ---------- */
function save() {
  $('#save').textContent = 'שומר…'; $('#save').classList.remove('error');
  clearTimeout(saveTimer);
  const mine = saveTimer = setTimeout(async () => {
    try { await writeProject({ screens, settings }); if (saveTimer === mine) saveTimer = 0; $('#save').textContent = StudioCloud.label(); }
    catch { $('#save').textContent = 'לא הצלחנו לשמור. כדאי להוריד גיבוי מתפריט הקבצים.'; $('#save').classList.add('error'); }
  }, 300);
}

function applySettings() { StudioPlayer.configure(settings); StudioFeeds.follow(settings, () => { renderStage(); renderValues(); }); }
function followSource() {
  stopSource(); const note = $('#source-note');
  if (note) note.textContent = settings.source ? 'טוען…' : '';
  stopSource = StudioPlayer.follow(settings.source, (good, detail) => { const line = $('#source-note'); if (line) line.textContent = good ? `עודכן ב־${detail.toLocaleTimeString('he-IL')}` : 'לא הצלחנו לקרוא את המקור. הוא צריך להיות JSON ולאפשר גישה מאתרים אחרים (CORS).'; if (good) { renderStage(); renderValues(); } });
}
async function load() { ({ screens, settings } = await readProject()); applySettings(); }

/* ---------- history ---------- */
let lastKey = '', lastTime = 0;
function remember(key = '') {
  // Typing in one field counts as a single step.
  if (key && key === lastKey && Date.now() - lastTime < 1200) { lastTime = Date.now(); return; }
  lastKey = key; lastTime = Date.now();
  history.push(JSON.stringify({ screens, active, settings })); if (history.length > 40) history.shift();
  $('#undo').disabled = false;
}
function undo() {
  const last = history.pop(); if (!last) return;
  const source = settings.source; ({ screens, active, settings } = JSON.parse(last)); selected = null; lastKey = ''; applySettings(); if (settings.source !== source) followSource();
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
function renderAll() { active = Math.min(active, screens.length - 1); renderStage(); renderProps(); renderScreens(); renderData(); }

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
    const automatic = button('הרקע שלי מעמוד הניהול', () => change(() => { page.auto = !page.auto; }), 'wide'); automatic.setAttribute('aria-pressed', page.auto);
    panel.append(heading('הגדרות המסך', 'h2'), automatic, Object.assign(document.createElement('p'), { className:'hint', textContent:page.auto ? 'את התמונה מעלים בעמוד הניהול, תחת "רקעים".' : 'כרגע למסך הזה יש רקע משלו.' }), heading('זמנים נפרדים'), row(button('שם וזמן', () => scatterTimes(true), 'wide'), button('זמן בלבד', () => scatterTimes(false), 'wide')), Object.assign(document.createElement('p'), { className:'hint', textContent:'כל זמן הופך לרכיב משלו, וגוררים אותו למקום המתאים. "זמן בלבד" מתאים לרקע שהשמות כבר כתובים עליו.' }), field('צבע רקע', bind(input('color', page.bg), page, 'bg')),
      button(page.bgImage ? 'החלפת תמונת הרקע' : 'תמונת רקע רק למסך הזה', () => pickImage('background'), 'wide'));
    if (page.bgImage) panel.append(button('הסרת תמונת הרקע', () => change(() => { page.bgImage = ''; }), 'wide'));
    panel.append(Object.assign(document.createElement('p'), { className:'hint', textContent:page.elements.length ? 'לחצו על רכיב במסך כדי לערוך אותו.' : 'המסך ריק. הוסיפו טקסט, תמונה או שעון מהסרגל למעלה.' }));
    return;
  }
  panel.append(heading(item.title || NAMES[item.type], 'h2'));
  const has = (...types) => types.includes(item.type);
  if (has('text', 'tag', 'list', 'table')) {
    const area = bind(input('textarea', item.text, { rows:has('text', 'tag') ? 4 : 7 }), item, 'text'); area.id = 'content';
    panel.append(field('תוכן', area), fieldPicker(name => insertField(name)));
    if (has('list')) panel.append(Object.assign(document.createElement('p'), { className:'hint', textContent:'שורה לכל פריט. הסימן | מפריד בין השם לערך.' }));
    if (has('table')) panel.append(Object.assign(document.createElement('p'), { className:'hint', textContent:'השורה הראשונה היא הכותרות. הסימן | מפריד בין עמודות.' }));
  }
  if (has('text', 'list', 'table')) { const auto = button('התאמת הטקסט למסגרת', () => change(() => { item.fit = !item.fit; }), 'wide'); auto.setAttribute('aria-pressed', Boolean(item.fit)); panel.append(auto); }
  if (has('clock')) panel.append(field('תצוגת שעה', bind(select([['long', 'שעות, דקות ושניות'], ['short', 'שעות ודקות']], item.format), item, 'format')));
  if (has('image')) panel.append(button('החלפת תמונה', () => pickImage('replace'), 'wide'), field('התאמה למסגרת', bind(select([['cover', 'ממלאת את המסגרת'], ['contain', 'נראית במלואה']], item.cover), item, 'cover')));
  if (has('text', 'clock', 'tag', 'list', 'table')) {
    panel.append(row(field('גודל טקסט', bind(input('number', item.size, { min:8, max:400 }), item, 'size', value => Math.min(400, Math.max(8, Number(value) || NaN)))), field('צבע טקסט', bind(input('color', item.color), item, 'color'))));
    panel.append(field('גופן', bind(select(FONTS.map(name => [name, name]), item.font), item, 'font')));
    const bold = button('מודגש', () => change(() => { item.bold = !item.bold; }), 'wide'); bold.setAttribute('aria-pressed', item.bold); panel.append(bold);
    const across = field('יישור', bind(select([['right', 'ימין'], ['center', 'מרכז'], ['left', 'שמאל']], item.align), item, 'align'));
    if (has('text', 'list', 'table')) panel.append(row(across, field('גובה', bind(select([['', 'רגיל'], ['top', 'למעלה'], ['middle', 'אמצע'], ['bottom', 'למטה']], item.valign), item, 'valign'))));
    else if (!has('tag')) panel.append(across);
    if (has('text', 'list', 'table')) panel.append(row(field('מרווח שורות', bind(input('number', item.line, { min:.8, max:3, step:.05 }), item, 'line', value => Math.min(3, Math.max(.8, Number(value) || NaN)))), field('מרווח אותיות', bind(input('number', item.spacing, { min:-5, max:40 }), item, 'spacing', value => Math.min(40, Math.max(-5, Number(value)))))), field('גלילה בזמן הצגה', bind(select([['none', 'ללא'], ['up', 'מלמטה למעלה'], ['down', 'מלמעלה למטה'], ['pingpong', 'הלוך ושוב']], item.scroll), item, 'scroll')));
  }
  if (has('line')) panel.append(row(field('עובי', bind(input('number', item.size, { min:1, max:60 }), item, 'size', value => Math.min(60, Math.max(1, Number(value) || NaN)))), field('צבע', bind(input('color', item.color), item, 'color'))));
  if (has('text', 'tag', 'shape', 'circle', 'list', 'table')) panel.append(row(field(has('text') ? 'צבע רקע' : 'צבע מילוי', bind(input('color', item.fill), item, 'fill')), field('אטימות (%)', bind(input('range', item.opacity, { min:0, max:100 }), item, 'opacity', Number))));
  if (has('text', 'list', 'table')) panel.append(field('ריפוד', bind(input('range', item.padding, { min:0, max:80 }), item, 'padding', Number)));
  if (has('list', 'table')) panel.append(field('צבע הדגשה', bind(input('color', item.accent), item, 'accent')));
  if (has('text', 'shape', 'image')) panel.append(field('עיגול פינות', bind(input('range', item.radius, { min:0, max:160 }), item, 'radius', Number)));
  const place = (key, label) => { const node = bind(input('number', Math.round(item[key])), item, key, Number); node.dataset.place = key; return field(label, node); };
  panel.append(heading('מיקום'), row(place('x', 'משמאל'), place('y', 'מלמעלה')), row(place('w', 'רוחב'), place('h', 'גובה')));
  panel.append(button('מרכוז לרוחב המסך', () => change(() => { item.x = Math.round((StudioPlayer.WIDTH - item.w) / 2); }), 'wide'));
  panel.append(row(button('הבאה לחזית', () => reorder(1), 'wide'), button('שליחה לרקע', () => reorder(-1), 'wide')), row(button('שכפול', duplicate, 'wide'), button('מחיקה', remove, 'wide danger')));
}

/* ---------- live fields and data ---------- */
const liveGroups = () => StudioLive.groups(new Date(), settings);
function fieldPicker(pick) {
  const node = document.createElement('select'); node.className = 'picker'; node.setAttribute('aria-label', 'הוספת שדה חי'); node.add(new Option('＋ הוספת שדה חי (מתעדכן לבד)', ''));
  liveGroups().forEach(([name, values]) => { const group = document.createElement('optgroup'); group.label = name; Object.entries(values).forEach(([key, value]) => group.append(new Option(`${key}: ${String(value).split('\n')[0].slice(0, 34) || '—'}`, key))); node.append(group); });
  node.onchange = () => { if (node.value) pick(node.value); node.value = ''; };
  return node;
}
function insertField(name) {
  const token = `{${name}}`, item = element(), area = $('#content');
  if (item && area) { const at = area.selectionStart ?? area.value.length, end = area.selectionEnd ?? at; area.value = area.value.slice(0, at) + token + area.value.slice(end); area.dispatchEvent(new Event('input')); area.focus(); area.setSelectionRange(at + token.length, at + token.length); return; }
  const { id, type, ...rest } = fieldItem(name, StudioLive.values(new Date(), settings)[name]); add(type, rest);
}
function changeSettings(action, key = '') { remember(key); action(); settings = normalizeSettings(settings); applySettings(); renderStage(); renderValues(); save(); }
function renderValues() {
  const box = $('#values'); if (!box) return;
  const open = new Set($$('details[open]', box).map(node => node.dataset.name));
  box.replaceChildren(...liveGroups().map(([name, values], index) => {
    const group = document.createElement('details'); group.dataset.name = name; group.open = box.childElementCount ? open.has(name) : index === 2;
    group.append(Object.assign(document.createElement('summary'), { textContent:name }), ...Object.entries(values).map(([key, value]) => { const node = button('', () => insertField(key), 'value'); node.append(Object.assign(document.createElement('span'), { textContent:key }), Object.assign(document.createElement('b'), { textContent:value || '—' })); node.title = `הוספת ${key} למסך`; return node; }));
    return group;
  }));
}
function renderData() {
  const panel = $('#data'); if (panel.contains(document.activeElement) && document.activeElement.matches('input:not([type=checkbox]),textarea')) { renderValues(); return; }
  const custom = !StudioLive.CITIES.some(city => city.name === settings.city), redraw = () => renderData();
  const city = select([...StudioLive.CITIES.map(c => [c.name, c.name]), ['*', 'מיקום אחר…']], custom ? '*' : settings.city);
  city.onchange = () => { changeSettings(() => { const found = StudioLive.CITIES.find(c => c.name === city.value); if (found) settings = { ...settings, ...found, city:found.name }; else settings.city = 'המקום שלנו'; }); redraw(); };
  const method = select([['chabad', 'אדמו״ר הזקן'], ['gra', 'הגר״א'], ['mga', 'מגן אברהם (72 דקות)']], settings.method); method.onchange = () => changeSettings(() => { settings.method = method.value; });
  const candles = input('number', settings.candles, { min:0, max:90 }); candles.onchange = () => changeSettings(() => { settings.candles = candles.value; });
  const check = (label, key) => { const box = document.createElement('label'), node = input('checkbox', ''); box.className = 'check'; node.checked = settings[key]; node.onchange = () => changeSettings(() => { settings[key] = node.checked; }); box.append(node, label); return box; };
  const nodes = [field('עיר', city)];
  if (custom) {
    const own = (label, key, attributes) => { const node = input(key === 'city' || key === 'tz' ? 'text' : 'number', settings[key], attributes); node.onchange = () => { changeSettings(() => { settings[key] = node.value; }); node.value = settings[key]; }; return field(label, node); };
    nodes.push(own('שם המקום', 'city', { maxLength:60 }), row(own('קו רוחב', 'lat', { step:.0001 }), own('קו אורך', 'lon', { step:.0001 })), row(own('גובה (מטר)', 'elevation', { min:0 }), own('אזור זמן', 'tz')), check('מנהג ארץ ישראל', 'israel'));
  }
  nodes.push(row(field('שיטת חישוב', method), field('נרות, דקות לפני השקיעה', candles)), check('להתחשב בגובה המקום', 'useElevation'), check('התאריך העברי מתחלף בשקיעה', 'nightDate'),
    Object.assign(document.createElement('p'), { className:'hint warn', textContent:'לפני שמציגים זמנים לציבור, כדאי לאשר אותם עם רב המקום.' }));
  const values = document.createElement('div'); values.id = 'values';
  nodes.push(heading('הערכים עכשיו'), Object.assign(document.createElement('p'), { className:'hint', textContent:'לחיצה מוסיפה את הערך למסך, והוא יתעדכן לבד.' }), values);

  const rows = (key, draw, create) => { const box = document.createElement('div'); settings[key].forEach((item, index) => { const line = document.createElement('div'); line.className = 'pair'; line.append(...draw(item, index), button('✕', () => { changeSettings(() => settings[key].splice(index, 1)); redraw(); }, 'small')); $('.small', line).setAttribute('aria-label', 'מחיקה'); box.append(line); }); box.append(button('＋ הוספה', () => { changeSettings(() => settings[key].push(create())); redraw(); $$(`[data-rows=${key}] .pair input`).at(-2)?.focus(); }, 'wide')); box.dataset.rows = key; return box; };
  const edit = (value, label, type, apply) => { const node = input(type, value, { placeholder:label }); node.setAttribute('aria-label', label); node.oninput = () => changeSettings(() => apply(node.value), `data-${label}`); return node; };
  nodes.push(heading('אירועים להיום'), rows('events', (item, index) => [edit(item.time, 'שעה', 'time', value => { settings.events[index].time = value; }), edit(item.title, 'שם האירוע', 'text', value => { settings.events[index].title = value; })], () => ({ title:'', time:'' })));
  nodes.push(heading('השדות שלי'), Object.assign(document.createElement('p'), { className:'hint', textContent:'טקסט שמופיע בכמה מסכים ומשנים במקום אחד: הקדשה, שם הרב, מיקום.' }), rows('fields', ([name, value], index) => [edit(name, 'שם השדה', 'text', text => { settings.fields[index][0] = text; }), edit(value, 'תוכן', 'text', text => { settings.fields[index][1] = text; })], () => ['', '']));
  const source = input('url', settings.source, { placeholder:'https://example.com/data.json' }); source.dir = 'ltr'; source.onchange = () => { if (source.value && !/^https:\/\//i.test(source.value)) toast('הכתובת צריכה להתחיל ב־https://'); changeSettings(() => { settings.source = source.value.trim(); }); source.value = settings.source; followSource(); };
  nodes.push(heading('מקור נתונים חיצוני'), field('כתובת JSON, מתרעננת כל דקה (לא חובה)', source), Object.assign(document.createElement('p'), { className:'hint', id:'source-note' }));
  panel.replaceChildren(...nodes); renderValues();
}

function change(action) { remember(); action(); renderAll(); save(); }
const reorder = direction => change(() => { const list = screen().elements, item = element(); list.splice(list.indexOf(item), 1); direction > 0 ? list.push(item) : list.unshift(item); });
function duplicate() { const item = element(); if (item) change(() => { const copy = { ...item, id:uid(), x:item.x + 30, y:item.y + 30 }; screen().elements.push(copy); selected = copy.id; }); }
function remove() { if (element()) change(() => { screen().elements = screen().elements.filter(item => item.id !== selected); selected = null; }); }
function add(type, extra = {}) { change(() => { const item = make(type, extra); item.x = extra.x ?? Math.round((StudioPlayer.WIDTH - item.w) / 2); item.y = extra.y ?? Math.round((StudioPlayer.HEIGHT - item.h) / 2); screen().elements.push(item); selected = item.id; }); if (matchMedia('(max-width:760px)').matches) setTab('design'); }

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

function scatterTimes(named) {
  change(() => {
    // The combined list is replaced in its own place, so no time appears twice.
    const list = screen().elements.find(item => item.text === '{לוח זמנים מלא}'), area = list || { x:850, y:110, w:400, h:500 };
    screen().elements = screen().elements.filter(item => item !== list);
    screen().elements.push(...separateTimes(named, area, settings.hidden));
  });
  toast('הזמנים נוספו. גררו כל אחד למקום שלו; לחיצה על זמן מראה איזה הוא.');
}

/* ---------- pointer and keyboard ---------- */
/* Lines an element up with the screen centre and with the edges and centres of its neighbours. */
function snap(item, axis, size, middle) {
  const lines = [middle], reach = 7;
  screen().elements.forEach(other => { if (other !== item && other[size] < 1200) lines.push(other[axis], other[axis] + other[size] / 2, other[axis] + other[size]); });
  let best = null;
  for (const line of lines) for (const part of [.5, 0, 1]) { const gap = Math.abs(item[axis] + item[size] * part - line); if (gap < reach && (!best || gap < best.gap)) best = { gap, line, to:Math.round(line - item[size] * part) }; }
  if (!best) return null; item[axis] = best.to; return best.line;
}
stage.addEventListener('pointerdown', event => {
  const node = event.target.closest('.el');
  const next = node?.dataset.id || null;
  if (next !== selected) { selected = next; markSelected(); renderProps(); }
  const item = element(); if (!item) return;
  event.preventDefault(); document.activeElement?.blur?.();
  const resizing = event.target.classList.contains('handle'), from = { px:event.clientX, py:event.clientY, x:item.x, y:item.y, w:item.w, h:item.h }, before = JSON.stringify({ screens, active, settings });
  let moved = false;
  const move = e => {
    const dx = (e.clientX - from.px) / scale, dy = (e.clientY - from.py) / scale;
    if (!moved && Math.hypot(dx, dy) < 4) return;
    moved = true;
    if (resizing) { item.w = Math.max(20, Math.round(from.w + dx)); item.h = Math.max(16, Math.round(from.h + dy)); if (item.type === 'circle') item.h = item.w; }
    else {
      item.x = Math.round(from.x + dx); item.y = Math.round(from.y + dy);
      const x = snap(item, 'x', 'w', 640), y = snap(item, 'y', 'h', 360);
      Object.assign($('.guide.v').style, { left:`${x - 1}px` }); $('.guide.v').hidden = x === null; Object.assign($('.guide.h').style, { top:`${y - 1}px` }); $('.guide.h').hidden = y === null;
      // Keep part of the element inside so it can always be grabbed again.
      item.x = Math.min(1240, Math.max(40 - item.w, item.x)); item.y = Math.min(690, Math.max(30 - item.h, item.y));
    }
    Object.assign(node.style, { left:`${item.x}px`, top:`${item.y}px`, width:`${item.w}px`, height:`${item.h}px` });
    if (resizing) StudioPlayer.resettle(node);
  };
  const up = () => {
    removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    $$('.guide').forEach(guide => { guide.hidden = true; });
    if (moved) { $$('[data-place]').forEach(node => { node.value = Math.round(item[node.dataset.place]); }); history.push(before); lastKey = ''; $('#undo').disabled = false; if (item.type === 'line' && resizing) renderStage(); save(); }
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
  if (step) { event.preventDefault(); remember(`${item.id}-move`); item.x += step[0] * (event.shiftKey ? 20 : 2); item.y += step[1] * (event.shiftKey ? 20 : 2); renderStage(); $$('[data-place]').forEach(node => { node.value = Math.round(item[node.dataset.place]); }); save(); }
});

/* ---------- images ---------- */
function pickImage(target) { imageTarget = target; $('#image-file').value = ''; $('#image-file').click(); }
$('#image-file').onchange = async event => {
  const file = event.target.files[0]; if (!file) return;
  try {
    const { src, ratio } = await shrinkPicture(file);
    if (imageTarget === 'background') change(() => { screen().bgImage = src; screen().auto = false; });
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
  const used = [...new Set(['Heebo', ...screens.flatMap(page => page.elements.map(item => item.font))])].filter(name => FONT_FILES[name]);
  const parts = await Promise.all(used.flatMap(name => [['he', 'U+0590-05FF,U+200C-2010,U+20AA,U+FB1D-FB4F'], ['la', 'U+0000-00FF,U+2000-200B,U+2011-206F,U+20AC']].map(async ([subset, range]) => {
    try {
      const bytes = new Uint8Array(await (await fetch(`fonts/${FONT_FILES[name]}-${subset}.woff2`)).arrayBuffer());
      let text = ''; bytes.forEach(byte => { text += String.fromCharCode(byte); });
      return `@font-face{font-family:"${name}";font-weight:200 900;src:url(data:font/woff2;base64,${btoa(text)}) format("woff2");unicode-range:${range}}`;
    } catch { return ''; }
  })));
  return parts.join('\n');
}
async function exportHtml() {
  const code = (await Promise.all(['live.js', 'feeds.js', 'player.js'].map(async name => (await fetch(name)).text()))).join('\n'), safeJson = value => JSON.stringify(value).replace(/</g, '\\u003c'), data = safeJson(screens);
  download('studioflow-presentation.html', `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>StudioFlow</title><style>${await fontCss()}
html,body{margin:0;height:100%;background:#000;overflow:hidden}#stage{position:absolute;left:0;top:0;width:1280px;height:720px;transform-origin:0 0;overflow:hidden}</style></head><body><div id="stage"></div><script>${code}
StudioPlayer.play(document.getElementById('stage'),document.documentElement,()=>SCREENS);<\/script></body></html>`.replace('StudioPlayer.play(document', () => `const SCREENS=${data},SETTINGS=${safeJson(settings)};\nStudioPlayer.configure(SETTINGS);StudioFeeds.follow(SETTINGS);StudioPlayer.follow(SETTINGS.source);\nStudioPlayer.play(document`), 'text/html');
  toast('המצגת ירדה. פותחים אותה בדפדפן של מסך התצוגה.');
}
$('#json-file').onchange = async event => {
  const file = event.target.files[0]; if (!file) return;
  try { const saved = JSON.parse(await file.text()), list = normalize(saved.screens); if (!list.length) throw new Error(); change(() => { screens = list; active = 0; selected = null; if (saved.settings) { settings = normalizeSettings(saved.settings); applySettings(); } }); followSource(); toast('הגיבוי נפתח. אפשר לחזור אחורה עם ↶'); }
  catch { toast('הקובץ הזה אינו גיבוי של StudioFlow'); }
};
function closeMenu() { $('#files-menu').hidden = true; $('#files').setAttribute('aria-expanded', 'false'); }
function setTab(name) { $('.app').dataset.tab = name; $$('[data-tab]:not(.app)').forEach(node => node.setAttribute('aria-current', node.dataset.tab === name || (name === 'design' && node.dataset.tab === 'screens' && Boolean(node.closest('.side-tabs'))))); }

$$('[data-add]').forEach(node => { node.onclick = () => node.dataset.add === 'image' ? pickImage('element') : add(node.dataset.add); });
$$('[data-tab]:not(.app)').forEach(node => { node.onclick = () => setTab(node.dataset.tab); });
$('#undo').onclick = undo;
$('#present').onclick = startShow; $('#exit').onclick = stopShow;
$('#files').onclick = event => { event.stopPropagation(); const open = $('#files-menu').hidden; $('#files-menu').hidden = !open; $('#files').setAttribute('aria-expanded', open); };
document.addEventListener('click', closeMenu);
$('#export-html').onclick = () => exportHtml().catch(() => toast('הייצוא נכשל. נסו שוב.'));
$('#export-json').onclick = () => download('studioflow-backup.json', JSON.stringify({ version:4, screens, settings }), 'application/json');
$('#import-json').onclick = () => { $('#json-file').value = ''; $('#json-file').click(); };
$('#new-screen').onclick = () => { const template = $('#template'); change(() => { screens.push(newScreen(template.value === 'blank' ? 'מסך חדש' : template.selectedOptions[0].text, template.value)); active = screens.length - 1; selected = null; }); };

const loaded = load().then(() => { renderAll(); resize(); followSource(); new ResizeObserver(resize).observe(wrap); setInterval(() => StudioPlayer.tick(stage), 500); setInterval(renderValues, 30000); if (location.hash === '#play') startShow(); });
/* A change made in the management page appears here right away, also while the show is running. */
async function reload() { if (saveTimer) return; const source = settings.source; await load(); selected = screen() && element() ? selected : null; history = []; $('#undo').disabled = true; renderAll(); if (settings.source !== source) followSource(); }
channel?.addEventListener('message', reload);
StudioCloud.watch((state, event) => { if (!saveTimer && !$('#save').classList.contains('error')) $('#save').textContent = StudioCloud.label(); if (event === 'loaded') reload(); if (event === 'replaced') toast('המסכים עודכנו ממכשיר אחר. מוצגת הגרסה החדשה.'); });
loaded.then(() => StudioCloud.start());
