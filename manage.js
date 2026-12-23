/* The everyday page: city, what is shown, backgrounds, messages and which screens are on. */
const TIMES_LIST = '{לוח זמנים מלא}', TIMES = ['הנץ החמה', 'סוף זמן קריאת שמע', 'סוף זמן תפילה', 'חצות היום', 'מנחה גדולה', 'שקיעה', 'צאת הכוכבים'];
const SECTIONS = { city:'עיר וזמנים', shown:'מה מוצג', backgrounds:'רקעים', screens:'מסכים', texts:'הודעות', remote:'מרחוק' };
let project = null, section = location.hash.includes('setup=') ? 'remote' : 'city', looking = 0, occasion = '', saving = 0, uploadFor = null;
const stage = $('#stage'), hint = (text, extra = '') => Object.assign(document.createElement('p'), { className:`hint ${extra}`, textContent:text });
const current = () => project.screens[looking];

function save() {
  $('#save').textContent = 'שומר…'; clearTimeout(saving);
  const mine = saving = setTimeout(async () => {
    try { await writeProject(project); $('#save').textContent = StudioCloud.label(); }
    catch { $('#save').textContent = 'השמירה נכשלה'; toast('לא הצלחנו לשמור. ייתכן שנגמר המקום בדפדפן.'); }
    if (saving === mine) saving = 0;
  }, 250);
}
function look() {
  StudioPlayer.configure(project.settings); StudioFeeds.follow(project.settings, () => { look(); if (section === 'shown') render(); });
  StudioPlayer.preview(occasion ? { key:occasion } : null);
  StudioPlayer.draw(stage, current(), true);
}
/* Every change goes through here. Pass redraw = false while the person is typing. */
function update(action, redraw = true) { action(project.settings); project.settings = normalizeSettings(project.settings); look(); save(); if (redraw) render(); }
const toggle = (label, on, action, detail = '') => {
  const box = document.createElement('label'), node = input('checkbox', ''); box.className = 'switch'; node.checked = on; node.onchange = () => action(node.checked);
  box.append(node, Object.assign(document.createElement('span'), { textContent:label })); if (detail) box.append(Object.assign(document.createElement('b'), { textContent:detail })); return box;
};
const typed = (value, label, apply, type = 'text') => { const node = input(type, value, type === 'textarea' ? { rows:3 } : {}); node.placeholder = label; node.setAttribute('aria-label', label); node.oninput = () => update(s => apply(s, node.value), false); return node; };

const PANES = {
  city() {
    const s = project.settings, custom = !StudioLive.CITIES.some(c => c.name === s.city), city = select([...StudioLive.CITIES.map(c => [c.name, c.name]), ['*', 'מיקום אחר…']], custom ? '*' : s.city);
    city.onchange = () => update(x => { const found = StudioLive.CITIES.find(c => c.name === city.value); if (found) Object.assign(x, found, { city:found.name }); else x.city = 'המקום שלנו'; });
    const nodes = [field('עיר', city)];
    if (custom) {
      const own = (label, key, type = 'number') => { const node = input(type, s[key], { step:'any' }); node.onchange = () => update(x => { x[key] = node.value; }); return field(label, node); };
      nodes.push(own('שם המקום', 'city', 'text'), row(own('קו רוחב', 'lat'), own('קו אורך', 'lon')), row(own('גובה (מטר)', 'elevation'), own('אזור זמן', 'tz', 'text')), toggle('מנהג ארץ ישראל', s.israel, on => update(x => { x.israel = on; })));
    }
    const method = select([['chabad', 'אדמו״ר הזקן'], ['gra', 'הגר״א'], ['mga', 'מגן אברהם (72 דקות)']], s.method); method.onchange = () => update(x => { x.method = method.value; });
    const candles = input('number', s.candles, { min:0, max:90 }); candles.onchange = () => update(x => { x.candles = candles.value; });
    nodes.push(row(field('שיטת חישוב', method), field('נרות, דקות לפני השקיעה', candles)), toggle('להתחשב בגובה המקום', s.useElevation, on => update(x => { x.useElevation = on; })), toggle('התאריך העברי מתחלף בשקיעה', s.nightDate, on => update(x => { x.nightDate = on; })), hint('לפני שמציגים זמנים לציבור, כדאי לאשר אותם עם רב המקום.', 'warn'));
    return nodes;
  },
  shown() {
    const s = project.settings, texts = project.screens.flatMap(page => page.elements.map(item => item.type === 'clock' ? '{שעה}' : item.text)).join('\n'), listed = texts.includes(TIMES_LIST);
    const nodes = [hint('מה שמכבים נעלם מכל המסכים, יחד עם הכותרת שלו. ההדלקה מחזירה אותו לאותו מקום.')];
    StudioLive.groups(new Date(), s).forEach(([name, values]) => {
      nodes.push(heading(name));
      Object.entries(values).forEach(([key, value]) => {
        const used = texts.includes(`{${key}}`) || (listed && TIMES.includes(key)), short = String(value || '—').split('\n')[0];
        if (used) { nodes.push(toggle(key, !s.hidden.includes(key), on => update(x => { x.hidden = on ? x.hidden.filter(item => item !== key) : [...x.hidden, key]; }), short)); return; }
        const line = document.createElement('div'); line.className = 'switch'; line.style.cursor = 'default';
        const add = button('＋ הוספה', () => { current().elements.push(fieldItem(key, value)); update(x => { x.hidden = x.hidden.filter(item => item !== key); }); toast(`${key} נוסף למסך "${current().name}". את המקום שלו קובעים בעורך.`); });
        add.setAttribute('aria-label', `הוספת ${key} למסך`);
        line.append(Object.assign(document.createElement('span'), { textContent:key }), Object.assign(document.createElement('b'), { textContent:short }), add); nodes.push(line);
      });
    });
    return nodes;
  },
  backgrounds() {
    const s = project.settings, b = s.backgrounds, now = StudioLive.occasion(new Date(), s);
    const card = (src, target, name) => {
      const tile = button(src ? '' : '＋ העלאת תמונה', () => upload(target), 'tile'); if (src) tile.style.backgroundImage = `url("${src}")`; tile.setAttribute('aria-label', `${src ? 'החלפת' : 'העלאת'} תמונה: ${name}`); return tile;
    };
    const nodes = [heading('הרקע שלי'), card(b.main, { main:true }, 'הרקע שלי'), hint('מומלצת תמונה לרוחב ביחס 16:9, למשל 1920×1080. לחיצה על התמונה מחליפה אותה.')];
    if (b.main) nodes.push(button('הסרת הרקע', () => update(x => { x.backgrounds.main = ''; }), 'wide danger'));
    if (!current().auto) nodes.push(hint(`למסך "${current().name}" יש כרגע רקע משלו.`, 'warn'), button('להשתמש ברקע שלי גם במסך הזה', () => update(() => { current().auto = true; }), 'wide'));
    nodes.push(heading('תמונה אחרת לשבת ולחגים (לא חובה)'), hint('בלי תמונה מיוחדת נשאר הרקע שלי. התמונה מתחלפת לבד בכניסת היום וחוזרת בצאתו.'));
    const chips = document.createElement('div'); chips.className = 'occasions';
    Object.entries(StudioLive.OCCASIONS).forEach(([key, name]) => { const chip = button(b.own[key] ? `${name} ✓` : name, () => { occasion = occasion === key ? '' : key; look(); render(); }, key === now.key ? 'now' : ''); chip.setAttribute('aria-pressed', key === occasion); chips.append(chip); });
    nodes.push(chips);
    if (occasion) { const name = StudioLive.OCCASIONS[occasion]; nodes.push(card(b.own[occasion], { occasion }, name)); if (b.own[occasion]) nodes.push(button(`הסרת התמונה של ${name}`, () => update(x => { delete x.backgrounds.own[occasion]; }), 'wide danger')); }
    nodes.push(heading('תאריכים מיוחדים שלי'), hint('יום הולדת, יארצייט או אירוע קהילתי. ביום הזה תוצג התמונה שתעלו, במקום הרקע הרגיל.'));
    s.dates.forEach((date, index) => {
      const line = document.createElement('div'); line.className = 'date-row';
      const day = select(Array.from({ length:30 }, (_, i) => [i + 1, gematriaDay(i + 1)]), date.day), month = select(Object.entries(StudioLive.MONTHS).filter(([key]) => key !== 'Adar II').map(([key, name]) => [key, name]), date.month);
      day.setAttribute('aria-label', 'יום'); month.setAttribute('aria-label', 'חודש'); day.value = date.day;
      day.onchange = () => update(x => { x.dates[index].day = Number(day.value); }); month.onchange = () => update(x => { x.dates[index].month = month.value; });
      const image = button(date.src ? 'החלפה' : 'תמונה', () => upload({ date:date.id })), erase = button('✕', () => update(x => { x.dates.splice(index, 1); }), 'small'); erase.setAttribute('aria-label', 'מחיקה');
      line.append(typed(date.name, 'שם היום', (x, value) => { x.dates[index].name = value; }), day, month, image, erase); nodes.push(line);
    });
    nodes.push(button('＋ הוספת תאריך', () => update(x => { x.dates.push({ id:uid(), name:'', day:1, month:'Nisan', src:'' }); }), 'wide'));
    return nodes;
  },
  screens() {
    const nodes = [hint('מסך כבוי לא יופיע בהצגה. ימים ושעות קובעים בעורך.')];
    project.screens.forEach((page, index) => {
      const seconds = input('number', page.seconds, { min:3, max:3600 }); seconds.onchange = () => update(() => { page.seconds = Math.min(3600, Math.max(3, Number(seconds.value) || 10)); });
      const automatic = button('הרקע שלי', () => update(() => { page.auto = !page.auto; })); automatic.setAttribute('aria-pressed', page.auto);
      const line = row(field('שניות על המסך', seconds), field('רקע', automatic)); automatic.style.width = '100%';
      nodes.push(heading(page.name), toggle('מוצג', !page.off, on => update(() => { page.off = !on; }), StudioPlayer.isOnAir(page) ? 'פעיל עכשיו' : 'לא פעיל כעת'), line);
      if (index !== looking) nodes.push(button('הצגה בתצוגה המקדימה', () => { looking = index; look(); render(); }, 'wide'));
    });
    return nodes;
  },
  remote() {
    const { state } = StudioCloud, nodes = [], problem = Object.assign(hint('', 'warn'), { id:'problem' });
    const MESSAGES = { login:'שם המשתמש או הסיסמה לא נכונים.', wait:'יותר מדי ניסיונות. נסו שוב בעוד רבע שעה.', code:'הקוד לא נמצא או שפג תוקפו.', taken:'השם הזה כבר תפוס.', details:'חסר פרט, או שהסיסמה קצרה מ־10 תווים.', offline:'אין חיבור לשרת. נסו שוב.' };
    const run = (node, action) => async event => { event?.preventDefault(); node.disabled = true; problem.textContent = ''; try { await action(); } catch (error) { problem.textContent = MESSAGES[error.code] || 'משהו השתבש. נסו שוב.'; } node.disabled = false; };
    const secret = (label, complete) => { const node = input('password', '', { autocomplete:complete, required:true }); return [node, field(label, node)]; };
    if (!state.name) {
      const code = new URLSearchParams(location.hash.slice(1)).get('setup'), form = document.createElement('form'), name = input('text', '', { autocomplete:'username', required:true, minLength:3, maxLength:60 }), [password, box] = secret(code ? 'סיסמה חדשה, לפחות 10 תווים' : 'סיסמה', code ? 'new-password' : 'current-password'), send = button(code ? 'יצירת החשבון' : 'כניסה', null, 'wide primary'); name.dir = 'ltr'; if (code) password.minLength = 10; send.type = 'submit';
      form.append(field('שם משתמש או אימייל', name), box, send); form.onsubmit = run(send, async () => { await StudioCloud.enter(code ? 'setup' : 'login', { name:name.value, password:password.value, code }); history.replaceState(null, '', location.pathname); await start(); toast('מחוברים. מעכשיו כל שינוי נשמר בענן.'); });
      return [hint(code ? 'יוצרים חשבון פעם אחת. אחר כך נכנסים איתו מכל מחשב או טלפון.' : 'נכנסים כדי לשמור בענן ולעדכן את המסכים מכל מקום.'), form, problem];
    }
    const list = document.createElement('div'), code = input('text', '', { inputMode:'numeric', maxLength:7, placeholder:'123 456' }), name = input('text', '', { maxLength:60, placeholder:'למשל: הכניסה לבית הכנסת' }), link = button('חיבור המסך', null, 'wide primary'); code.dir = 'ltr';
    const show = async () => { try { const { devices } = await StudioCloud.call('devices'); list.replaceChildren(...(devices.length ? devices.map(device => { const line = document.createElement('div'), minutes = Math.round((Date.now() - device.seen) / 60000), live = minutes < 5; line.className = 'switch'; const erase = button('ניתוק', async () => { if (erase.dataset.sure) { await StudioCloud.call(`devices/${device.id}`, { method:'DELETE' }).catch(() => toast('הניתוק נכשל. נסו שוב.')); show(); } else { erase.dataset.sure = 1; erase.textContent = 'לנתק?'; } }, 'danger'); line.append(Object.assign(document.createElement('span'), { textContent:device.name }), Object.assign(document.createElement('b'), { className:live ? 'live' : '', textContent:live ? '● מחובר' : `נראה לאחרונה ${new Date(device.seen).toLocaleString('he-IL', { dateStyle:'short', timeStyle:'short' })}` }), erase); return line; }) : [hint('עוד לא חובר מסך.')])); } catch { list.replaceChildren(hint('לא הצלחנו לטעון את רשימת המסכים.', 'warn')); } };
    link.onclick = run(link, async () => { await StudioCloud.call('devices', { method:'POST', data:{ code:code.value, name:name.value.trim() || 'מסך' } }); toast('המסך חובר. הוא יתחיל להציג בתוך כמה שניות.'); code.value = name.value = ''; await show(); });
    nodes.push(hint(`מחוברים בשם ${state.name}. שינוי כאן מגיע למסכים בתוך כמה שניות.`), heading('המסכים שלי'), list, heading('חיבור מסך חדש'), hint(`פותחים במסך את הכתובת ${location.host}/display.html ומקלידים כאן את הקוד שמופיע עליו.`), row(field('הקוד מהמסך', code), field('שם המסך', name)), link, problem);
    const [old, oldBox] = secret('הסיסמה הנוכחית', 'current-password'), [fresh, freshBox] = secret('סיסמה חדשה, לפחות 10 תווים', 'new-password'), more = document.createElement('details'), swap = button('החלפת הסיסמה', null, 'wide'), form = document.createElement('form'); form.style.padding = '0 11px 11px'; swap.type = 'submit'; form.append(oldBox, freshBox, swap); form.onsubmit = run(swap, async () => { await StudioCloud.call('password', { method:'POST', data:{ old:old.value, password:fresh.value } }); old.value = fresh.value = ''; toast('הסיסמה הוחלפה. שאר המכשירים נותקו מהחשבון.'); });
    const out = button('יציאה מהחשבון', null, 'wide danger'); out.onclick = run(out, async () => { await StudioCloud.leave(); render(); }); more.append(Object.assign(document.createElement('summary'), { textContent:'סיסמה ויציאה' }), form, out);
    const aside = document.createElement('div'); StudioCloud.before().then(old => { if (old) aside.append(hint('הגרסה שהייתה בדפדפן הזה לפני הענן נשמרה בצד.'), button('הורדת הגרסה הקודמת', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(old)], { type:'application/json' })); a.download = 'studioflow-before-cloud.json'; a.click(); }, 'wide')); });
    nodes.push(more, aside); show(); return nodes;
  },
  texts() {
    const s = project.settings, nodes = [field('ההודעה בתחתית הלוח', typed(s.message, 'הודעה', (x, value) => { x.message = value; }, 'textarea')), hint('בכל מסך אפשר לשבץ אותה בעורך עם השדה {הודעה}.')];
    const pairs = (key, draw, create) => { s[key].forEach((item, index) => { const line = document.createElement('div'), erase = button('✕', () => update(x => { x[key].splice(index, 1); }), 'small'); erase.setAttribute('aria-label', 'מחיקה'); line.className = 'pair'; line.append(...draw(item, index), erase); nodes.push(line); }); nodes.push(button('＋ הוספה', () => update(x => { x[key].push(create()); }), 'wide')); };
    nodes.push(heading('אירועים להיום')); pairs('events', (item, i) => [typed(item.time, 'שעה', (x, value) => { x.events[i].time = value; }, 'time'), typed(item.title, 'שם האירוע', (x, value) => { x.events[i].title = value; })], () => ({ title:'', time:'' }));
    nodes.push(heading('השדות שלי')); pairs('fields', ([name, value], i) => [typed(name, 'שם השדה', (x, text) => { x.fields[i][0] = text; }), typed(value, 'תוכן', (x, text) => { x.fields[i][1] = text; })], () => ['', '']);
    return nodes;
  }
};
const gematriaDay = n => n === 15 ? 'ט״ו' : n === 16 ? 'ט״ז' : ['', 'י', 'כ', 'ל'][Math.floor(n / 10)] + ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'][n % 10];

function render() {
  const pane = $('#pane'), scroll = pane.scrollTop;
  $('#sections').replaceChildren(...Object.entries(SECTIONS).map(([key, name]) => { const node = button(name, () => { section = key; occasion = ''; pane.scrollTop = 0; render(); look(); }); node.setAttribute('aria-current', key === section); return node; }));
  pane.replaceChildren(heading(SECTIONS[section], 'h2'), ...PANES[section]()); pane.scrollTop = scroll;
  const screens = select(project.screens.map((page, index) => [String(index), page.name]), String(looking)); screens.onchange = () => { looking = Number(screens.value); look(); render(); };
  const days = select([['', 'עכשיו'], ...Object.entries(StudioLive.OCCASIONS)], occasion); days.onchange = () => { occasion = days.value; look(); if (section === 'backgrounds') render(); };
  $('#look-bar').replaceChildren(field('מסך', screens), field('הרקע ביום', days));
}
function upload(target) { uploadFor = target; $('#picture').value = ''; $('#picture').click(); }
$('#picture').onchange = async event => {
  const file = event.target.files[0]; if (!file) return;
  try {
    const { src } = await shrinkPicture(file), target = uploadFor;
    update(x => { if (target.date) { const date = x.dates.find(item => item.id === target.date); if (date) date.src = src; } else if (target.main) { x.backgrounds.main = src; project.screens.forEach(page => { if (!page.bgImage) page.auto = true; }); } else x.backgrounds.own[target.occasion] = src; });
  } catch { toast('לא הצלחנו לפתוח את התמונה. נסו קובץ JPG או PNG.'); }
};
async function start() { project = await readProject(); looking = Math.min(looking, project.screens.length - 1); look(); render(); }
const busy = () => document.activeElement?.matches('#pane input,#pane textarea,#pane select');
async function reload() { if (saving) return; if (!busy()) return start(); project = await readProject(); looking = Math.min(looking, project.screens.length - 1); look(); }
channel?.addEventListener('message', reload);
StudioCloud.watch((state, event) => { if (!saving) $('#save').textContent = StudioCloud.label(); if (event === 'loaded') reload(); if (event === 'replaced') toast('המסכים עודכנו ממכשיר אחר. מוצגת הגרסה החדשה.'); });
const ready = start(); ready.then(() => StudioCloud.start()).then(() => { if (section === 'remote') render(); });
ready.then(() => { const size = () => StudioPlayer.fit(stage, $('#stage-wrap')); size(); new ResizeObserver(size).observe($('#stage-wrap')); setInterval(() => StudioPlayer.tick(stage, true), 500); StudioPlayer.follow(project.settings.source, good => { if (good) { look(); if (section === 'shown') render(); } }); });
