/*
 * Draws screens, keeps their live values current and decides which screen is on air.
 * Used by the editor and copied as-is, with live.js, into exported presentations.
 */
const StudioPlayer = (() => {
  const WIDTH = 1280, HEIGHT = 720, items = new WeakMap();
  const TEXTUAL = ['text', 'tag', 'list', 'table'];
  let settings = {}, live = {}, liveAt = 0;
  const configure = value => { settings = value || {}; liveAt = 0; };
  const refresh = () => { const now = Date.now(); if (Math.floor(now / 1000) !== liveAt) { liveAt = Math.floor(now / 1000); live = StudioLive.values(new Date(now), settings); } return live; };
  const cells = text => String(text || '').split('\n').filter(line => line.trim()).map(line => line.split('|').map(cell => cell.trim()));
  const clockText = format => refresh()[format === 'short' ? 'שעה' : 'שעה עם שניות'];
  const paint = (hex, percent = 100) => { const n = parseInt(String(hex).slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${percent / 100})`; };

  /* Fills one element with its current text. Returns false when nothing changed. */
  function fill(node, item) {
    const text = StudioLive.resolve(item.text, refresh(), settings.hidden), inner = node.firstChild;
    if (node.dataset.text === text) return false;
    node.dataset.text = text;
    if (item.type === 'text' || item.type === 'tag') inner.textContent = text;
    if (item.type === 'list') inner.replaceChildren(...cells(text).map(([label, value = '']) => {
      const row = document.createElement('div'), name = document.createElement('span'), data = document.createElement('b');
      name.textContent = label; data.textContent = value; data.style.color = item.accent; data.style.fontVariantNumeric = 'tabular-nums';
      Object.assign(row.style, { display:'flex', justifyContent:'space-between', alignItems:'center', gap:'16px', padding:'.28em .6em', marginBottom:'.28em', borderRadius:'10px', background:paint(item.fill, item.opacity) });
      row.append(name, data); return row;
    }));
    if (item.type === 'table') {
      const table = document.createElement('table');
      Object.assign(table.style, { width:'100%', borderCollapse:'collapse', font:'inherit', color:'inherit' });
      cells(text).forEach((line, index) => {
        const row = table.insertRow();
        line.forEach(value => { const cell = document.createElement(index ? 'td' : 'th'); cell.textContent = value; Object.assign(cell.style, { padding:'.3em .5em', border:`2px solid ${item.accent}55`, textAlign:item.align, background:index ? 'transparent' : paint(item.fill, item.opacity) }); row.append(cell); });
      });
      inner.replaceChildren(table);
    }
    return true;
  }
  /* Live text changes length every day, so it can shrink to stay inside its frame. */
  function settle(node, item, moving) {
    const inner = node.firstChild; if (!inner) return;
    inner.getAnimations().forEach(animation => animation.cancel());
    node.style.fontSize = `${item.size}px`;
    const room = node.clientHeight - 2 * (item.padding || 0), wide = node.clientWidth - 2 * (item.padding || 0);
    if (item.fit && (!item.scroll || item.scroll === 'none')) {
      const fits = () => inner.scrollHeight <= room + 1 && inner.scrollWidth <= wide + 1;
      if (!fits()) { let low = 8, high = item.size; while (high - low > .5) { const size = (low + high) / 2; node.style.fontSize = `${size}px`; if (fits()) low = size; else high = size; } node.style.fontSize = `${low}px`; }
    }
    if (moving && item.scroll && item.scroll !== 'none') {
      const height = inner.scrollHeight, speed = 40, extra = height - room;
      if (item.scroll === 'pingpong') { if (extra > 0) inner.animate([{ transform:'translateY(0)' }, { transform:'translateY(0)', offset:.12 }, { transform:`translateY(${-extra}px)`, offset:.88 }, { transform:`translateY(${-extra}px)` }], { duration:Math.max(4000, extra / speed * 1300), iterations:Infinity, direction:'alternate' }); }
      else { const frames = [{ transform:`translateY(${room}px)` }, { transform:`translateY(${-height}px)` }]; inner.animate(item.scroll === 'up' ? frames : frames.reverse(), { duration:(height + room) / speed * 1000, iterations:Infinity }); }
    }
  }

  function drawElement(item) {
    const node = document.createElement('div');
    node.className = 'el'; node.dataset.id = item.id; items.set(node, item);
    Object.assign(node.style, {
      position:'absolute', left:`${item.x}px`, top:`${item.y}px`, width:`${item.w}px`, height:`${item.h}px`, direction:'rtl', boxSizing:'border-box',
      color:item.color, font:`${item.bold ? 700 : 400} ${item.size}px/${item.line || 1.35} "${item.font}",Arial,sans-serif`, textAlign:item.align, whiteSpace:'pre-wrap', overflowWrap:'anywhere'
    });
    if (TEXTUAL.includes(item.type)) {
      const inner = document.createElement('div'); inner.style.minWidth = '0'; node.append(inner);
      const start = item.type === 'list' || item.type === 'table';
      Object.assign(node.style, { display:'flex', flexDirection:'column', justifyContent:{ top:'flex-start', middle:'center', bottom:'flex-end' }[item.valign || (start ? 'top' : item.type === 'tag' ? 'middle' : 'top')], letterSpacing:`${item.spacing || 0}px`, padding:`${item.padding || 0}px` });
      if (item.type === 'text' && item.opacity > 0) Object.assign(node.style, { background:paint(item.fill, item.opacity), borderRadius:`${item.radius || 0}px` });
      if (item.type === 'tag') Object.assign(node.style, { background:paint(item.fill, item.opacity), borderRadius:'999px', textAlign:'center' });
      if (item.scroll && item.scroll !== 'none') { node.style.overflow = 'hidden'; node.style.justifyContent = 'flex-start'; }
      fill(node, item);
    }
    if (item.type === 'clock') { node.dataset.clock = item.format || 'long'; Object.assign(node.style, { fontVariantNumeric:'tabular-nums', whiteSpace:'nowrap' }); node.textContent = clockText(item.format); }
    if (item.type === 'shape' || item.type === 'circle') Object.assign(node.style, { background:paint(item.fill, item.opacity), borderRadius:item.type === 'circle' ? '50%' : `${item.radius || 0}px` });
    if (item.type === 'line') { const bar = document.createElement('div'); Object.assign(bar.style, { height:`${item.size}px`, background:item.color, borderRadius:'99px', marginTop:`${Math.max(0, (item.h - item.size) / 2)}px` }); node.append(bar); }
    if (item.type === 'image') {
      const picture = document.createElement('img');
      picture.src = item.src; picture.alt = ''; picture.draggable = false;
      Object.assign(picture.style, { width:'100%', height:'100%', objectFit:item.cover || 'cover', borderRadius:`${item.radius || 0}px`, display:'block', pointerEvents:'none' });
      node.append(picture);
    }
    return node;
  }
  const showing = new WeakMap();
  const isOff = item => TEXTUAL.includes(item.type) ? StudioLive.isHidden(item.text, settings.hidden) : item.type === 'clock' && Boolean(settings.hidden?.includes('שעה'));
  const textNodes = root => [...root.querySelectorAll('.el')].filter(node => TEXTUAL.includes(items.get(node)?.type));

  let force = null;
  const preview = value => { force = value; };
  /* The person's own picture for this moment: a special date, then the occasion, then the main background. */
  function occasionPicture() {
    const chosen = settings.backgrounds || {}, now = force || StudioLive.occasion(new Date(), settings), date = now.key === 'own' && settings.dates?.find(item => item.id === now.id)?.src;
    return date || chosen.own?.[now.key] || chosen.main || '';
  }
  function backdrop(stage, screen) {
    const picture = (screen.auto && occasionPicture()) || screen.bgImage;
    if (stage.dataset.picture === (picture || '-') && stage.dataset.color === (screen.bg || '')) return;
    stage.dataset.picture = picture || '-'; stage.dataset.color = screen.bg || '';
    Object.assign(stage.style, { backgroundColor:screen.bg || '#111111', backgroundImage:picture ? `url("${picture}")` : 'none', backgroundSize:'cover', backgroundPosition:'center' });
  }

  function draw(stage, screen, moving = false) {
    stage.querySelectorAll('.el').forEach(node => node.remove());
    backdrop(stage, screen); showing.set(stage, screen);
    // Switched-off items are left out of the show, and stay reachable in the editor.
    screen.elements.forEach(item => { const off = isOff(item); if (off && moving) return; const node = drawElement(item); if (off) { node.classList.add('is-off'); node.dataset.off = 'מוסתר'; } stage.append(node); });
    const all = () => textNodes(stage).forEach(node => settle(node, items.get(node), moving));
    all();
    // Measure again once the fonts of this screen are ready.
    document.fonts?.ready.then(all);
  }
  const resettle = node => { const item = items.get(node); if (item && TEXTUAL.includes(item.type)) settle(node, item, false); };

  function isOnAir(screen, now = new Date()) {
    if (screen.off) return false;
    if (!screen.days.includes(now.getDay() + 1)) return false;
    if (screen.start && now < new Date(screen.start)) return false;
    return !(screen.end && now >= new Date(screen.end));
  }

  function fit(stage, box) {
    const scale = Math.min(box.clientWidth / WIDTH, box.clientHeight / HEIGHT);
    stage.style.transform = `translate(${(box.clientWidth - WIDTH * scale) / 2}px,${(box.clientHeight - HEIGHT * scale) / 2}px) scale(${scale})`;
    return scale;
  }

  function tick(root, moving = false) {
    if (showing.has(root)) backdrop(root, showing.get(root));
    root.querySelectorAll('[data-clock]').forEach(node => { const text = clockText(node.dataset.clock); if (node.firstChild?.nodeValue !== text) node.firstChild.nodeValue = text; });
    textNodes(root).forEach(node => { const item = items.get(node); if (StudioLive.hasFields(item.text) && fill(node, item)) settle(node, item, moving); });
  }

  /* Reads the optional JSON source once a minute. The last good answer stays on screen when it fails. */
  function follow(source, report = () => {}) {
    if (!/^https:\/\//i.test(source || '')) { StudioLive.setExternal({}); return () => {}; }
    let stopped = false;
    const load = async () => {
      try {
        const response = await fetch(source, { cache:'no-store', credentials:'omit', signal:AbortSignal.timeout?.(15000) });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const text = await response.text(); if (text.length > 500000) throw new Error('הקובץ גדול מדי');
        const data = JSON.parse(text); if (stopped) return;
        StudioLive.setExternal(data); liveAt = 0; report(true, new Date());
      } catch (error) { if (!stopped) report(false, error); }
    };
    load(); const timer = setInterval(load, 60000);
    return () => { stopped = true; clearInterval(timer); };
  }

  /* Shows every screen that is on air, one after another. Returns a function that stops it. */
  function play(stage, box, getScreens) {
    let current = null, until = 0, shown = null;
    const step = () => {
      const on = getScreens().filter(screen => isOnAir(screen));
      if (!on.length) {
        if (current !== 'none') { current = 'none'; draw(stage, { bg:'#000000', elements:[{ id:'empty', type:'text', x:140, y:320, w:1000, h:80, text:'אין מסך פעיל כרגע לפי לוח הזמנים', size:40, color:'#8fa3bd', font:'Heebo', align:'center' }] }); }
        return;
      }
      const index = on.findIndex(screen => screen.id === current);
      if (index < 0 || (Date.now() >= until && on.length > 1)) {
        const next = on[(index + 1) % on.length];
        current = next.id; until = Date.now() + Math.max(3, Number(next.seconds) || 10) * 1000;
        shown = next; draw(stage, next, true);
      } else if (on[index] !== shown) { shown = on[index]; draw(stage, shown, true); } // edited meanwhile
      tick(stage, true);
    };
    const resize = () => fit(stage, box);
    resize(); step();
    const timer = setInterval(step, 500);
    addEventListener('resize', resize);
    return () => { clearInterval(timer); removeEventListener('resize', resize); };
  }

  return { WIDTH, HEIGHT, configure, preview, occasionPicture, draw, resettle, isOff, isOnAir, fit, tick, follow, play };
})();
