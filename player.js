/*
 * Draws screens and decides which of them is on air.
 * Used by the editor and copied as-is into exported presentations,
 * so it must not depend on anything outside this file.
 */
const StudioPlayer = (() => {
  const WIDTH = 1280, HEIGHT = 720;
  const cells = text => String(text || '').split('\n').filter(line => line.trim()).map(line => line.split('|').map(cell => cell.trim()));
  const clockText = format => new Date().toLocaleTimeString('he-IL', { hour:'2-digit', minute:'2-digit', ...(format === 'short' ? {} : { second:'2-digit' }), hour12:false });

  function drawElement(item) {
    const node = document.createElement('div');
    node.className = 'el'; node.dataset.id = item.id;
    Object.assign(node.style, {
      position:'absolute', left:`${item.x}px`, top:`${item.y}px`, width:`${item.w}px`, height:`${item.h}px`, direction:'rtl', boxSizing:'border-box',
      color:item.color, font:`${item.bold ? 700 : 400} ${item.size}px/1.35 "${item.font}",Arial,sans-serif`, textAlign:item.align, whiteSpace:'pre-wrap', overflowWrap:'anywhere'
    });
    if (item.type === 'text') node.textContent = item.text;
    if (item.type === 'clock') { node.dataset.clock = item.format || 'long'; node.style.fontVariantNumeric = 'tabular-nums'; node.style.whiteSpace = 'nowrap'; node.textContent = clockText(item.format); }
    if (item.type === 'tag') {
      node.textContent = item.text;
      Object.assign(node.style, { background:item.fill, borderRadius:'999px', display:'grid', placeItems:'center', textAlign:'center' });
    }
    if (item.type === 'shape' || item.type === 'circle') Object.assign(node.style, { background:item.fill, borderRadius:item.type === 'circle' ? '50%' : `${item.radius || 0}px` });
    if (item.type === 'line') { const bar = document.createElement('div'); Object.assign(bar.style, { height:`${item.size}px`, background:item.color, borderRadius:'99px', marginTop:`${Math.max(0, (item.h - item.size) / 2)}px` }); node.append(bar); }
    if (item.type === 'image') {
      const picture = document.createElement('img');
      picture.src = item.src; picture.alt = ''; picture.draggable = false;
      Object.assign(picture.style, { width:'100%', height:'100%', objectFit:item.fit || 'cover', borderRadius:`${item.radius || 0}px`, display:'block', pointerEvents:'none' });
      node.append(picture);
    }
    if (item.type === 'list') cells(item.text).forEach(([label, value = '']) => {
      const row = document.createElement('div'), name = document.createElement('span'), data = document.createElement('b');
      name.textContent = label; data.textContent = value; data.style.color = item.accent;
      Object.assign(row.style, { display:'flex', justifyContent:'space-between', gap:'16px', padding:'.28em .5em', marginBottom:'.3em', borderRadius:'10px', background:item.fill });
      row.append(name, data); node.append(row);
    });
    if (item.type === 'table') {
      const table = document.createElement('table');
      Object.assign(table.style, { width:'100%', borderCollapse:'collapse', font:'inherit', color:'inherit' });
      cells(item.text).forEach((line, index) => {
        const row = table.insertRow();
        line.forEach(text => {
          const cell = document.createElement(index ? 'td' : 'th');
          cell.textContent = text;
          Object.assign(cell.style, { padding:'.3em .5em', border:`2px solid ${item.accent}55`, textAlign:item.align, background:index ? 'transparent' : item.fill });
          row.append(cell);
        });
      });
      node.append(table);
    }
    return node;
  }

  function draw(stage, screen) {
    stage.querySelectorAll('.el').forEach(node => node.remove());
    Object.assign(stage.style, { backgroundColor:screen.bg || '#111111', backgroundImage:screen.bgImage ? `url("${screen.bgImage}")` : 'none', backgroundSize:'cover', backgroundPosition:'center' });
    screen.elements.forEach(item => stage.append(drawElement(item)));
  }

  function isOnAir(screen, now = new Date()) {
    if (!screen.days.includes(now.getDay() + 1)) return false;
    if (screen.start && now < new Date(screen.start)) return false;
    return !(screen.end && now >= new Date(screen.end));
  }

  function fit(stage, box) {
    const scale = Math.min(box.clientWidth / WIDTH, box.clientHeight / HEIGHT);
    stage.style.transform = `translate(${(box.clientWidth - WIDTH * scale) / 2}px,${(box.clientHeight - HEIGHT * scale) / 2}px) scale(${scale})`;
    return scale;
  }

  const tick = root => root.querySelectorAll('[data-clock]').forEach(node => { node.textContent = clockText(node.dataset.clock); });

  /* Shows every screen that is on air, one after another. Returns a function that stops it. */
  function play(stage, box, getScreens) {
    let current = null, until = 0;
    const step = () => {
      const live = getScreens().filter(screen => isOnAir(screen));
      if (!live.length) {
        if (current !== 'none') { current = 'none'; draw(stage, { bg:'#000000', elements:[{ id:'empty', type:'text', x:140, y:320, w:1000, h:80, text:'אין מסך פעיל כרגע לפי לוח הזמנים', size:40, color:'#8fa3bd', font:'Heebo', align:'center' }] }); }
        return;
      }
      const index = live.findIndex(screen => screen.id === current);
      if (index < 0 || (Date.now() >= until && live.length > 1)) {
        const next = live[(index + 1) % live.length];
        current = next.id; until = Date.now() + Math.max(3, Number(next.seconds) || 10) * 1000;
        draw(stage, next);
      }
      tick(stage);
    };
    const resize = () => fit(stage, box);
    resize(); step();
    const timer = setInterval(step, 500);
    addEventListener('resize', resize);
    return () => { clearInterval(timer); removeEventListener('resize', resize); };
  }

  return { WIDTH, HEIGHT, draw, drawElement, isOnAir, fit, tick, play };
})();
