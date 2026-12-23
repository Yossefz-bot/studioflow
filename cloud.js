/*
 * Keeps the project of a signed-in person in the cloud, so any computer or phone can change it and every paired display follows.
 * The copy in this browser always comes first: work goes on without a connection and is sent when it returns.
 */
const StudioCloud = (() => {
  const state = { name:'', status:'local' }, watchers = [];
  const tell = (event = '') => watchers.forEach(run => run(state, event));
  async function call(path, { method = 'GET', data, raw, type } = {}) {
    let answer; try { answer = await fetch(`/api/${path}`, { method, cache:'no-store', headers:{ ...(method === 'GET' ? {} : { 'x-studioflow':'1' }), ...(raw ? { 'content-type':type } : data ? { 'content-type':'application/json' } : {}) }, body:raw || (data && JSON.stringify(data)), signal:AbortSignal.timeout?.(60000) }); } catch { throw Object.assign(new Error('offline'), { code:'offline' }); }
    const result = await answer.json().catch(() => null);
    if (!answer.ok || !result) throw Object.assign(new Error(result?.error || 'offline'), { code:result?.error || 'offline', status:answer.status });
    return result;
  }
  const read = key => store('readonly', s => s.get(key)), write = (key, value) => store('readwrite', s => s.put(value, key));
  const alone = run => navigator.locks ? navigator.locks.request('studioflow-cloud', run) : run();

  /* Pictures travel apart from the text of the project, each one once. */
  const digest = async text => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map(b => b.toString(16).padStart(2, '0')).join('');
  async function walk(value, change) {
    if (typeof value === 'string') return change(value);
    if (Array.isArray(value)) return Promise.all(value.map(item => walk(item, change)));
    if (value && typeof value === 'object') return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([key, item]) => [key, await walk(item, change)])));
    return value;
  }
  async function pack(project) {
    const known = (await read('pictures')) || {}, sending = new Map();
    const packed = await walk(project, value => {
      if (!value.startsWith('data:image/')) return value;
      if (!sending.has(value)) sending.set(value, (async () => { const id = await digest(value); if (known[id]?.startsWith(`${state.name}:`)) return `media:${known[id].slice(state.name.length + 1)}`; const blob = await (await fetch(value)).blob(), sent = await call('media', { method:'POST', raw:blob, type:blob.type }); known[id] = `${state.name}:${sent.id}`; return `media:${sent.id}`; })());
      return sending.get(value);
    });
    await write('pictures', known); return packed;
  }
  async function unpack(project, get = path => fetch(`/api/${path}`)) {
    const loading = new Map();
    return walk(project, value => {
      const id = /^media:([0-9a-f]{24}\/[0-9a-f]{64})$/.exec(value)?.[1]; if (!id) return value;
      if (!loading.has(id)) loading.set(id, (async () => { const answer = await get(`media/${id}`); if (answer.status === 404) return ''; if (!answer.ok) throw new Error('picture'); const blob = await answer.blob(); return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(blob); }); })());
      return loading.get(id);
    });
  }

  const same = (a, b) => JSON.stringify([a?.screens, a?.settings]) === JSON.stringify([b?.screens, b?.settings]);
  async function pull(remote, force = false) {
    const before = (await read('cloud'))?.edit || '', project = await unpack(remote.project), clean = { version:4, screens:normalize(project.screens), settings:normalizeSettings(project.settings) };
    // Something typed here while the pictures were loading is newer, and goes through the normal check.
    const taken = await store('readwrite', s => { const request = s.get('cloud'); request.onsuccess = () => { if (!force && (request.result?.edit || '') !== before) return; s.put({ name:state.name, version:remote.version, dirty:false, edit:'' }, 'cloud'); s.put(clean, 'current'); }; return request; });
    if (!force && (taken?.edit || '') !== before) return false;
    channel?.postMessage('saved'); tell('loaded'); return true;
  }
  let running = null;
  function sync() { running ||= alone(once).catch(error => { if (error.code === 'signed-out') { state.name = ''; state.status = 'local'; } else state.status = 'offline'; tell(); }).finally(() => { running = null; }); return running; }
  async function once() {
    if (!state.name) return;
    const mine = await read('current'), meta = await read('cloud');
    if (meta?.name !== state.name) {
      // First time in this browser: an existing cloud project wins, and the local one is kept aside.
      const remote = await call('project');
      if (remote.version) { if (mine && !same(mine, remote.project)) await write('before-cloud', mine); await pull(remote, true); state.status = 'saved'; tell('linked'); return; }
      const project = mine || await readProject(), sent = await call('project', { method:'PUT', data:{ base:0, project:await pack({ screens:project.screens, settings:project.settings }) } });
      await store('readwrite', s => { if (!mine) s.put({ version:4, ...project }, 'current'); return s.put({ name:state.name, version:sent.version, dirty:false, edit:'' }, 'cloud'); }); state.status = 'saved'; tell(); return;
    }
    if (meta.dirty) {
      state.status = 'sending'; tell();
      try {
        const sent = await call('project', { method:'PUT', data:{ base:meta.version, project:await pack({ screens:mine.screens, settings:mine.settings }) } });
        await store('readwrite', s => { const request = s.get('cloud'); request.onsuccess = () => s.put({ ...request.result, version:sent.version, dirty:request.result.edit !== meta.edit }, 'cloud'); return request; });
        if ((await read('cloud')).dirty) later(); state.status = 'saved'; tell();
      } catch (error) {
        if (error.code !== 'newer') throw error;
        await write('before-cloud', mine); await pull(await call('project'), true); state.status = 'saved'; tell('replaced');
      }
      return;
    }
    const remote = await call(`project?v=${meta.version}`); if (remote.project && remote.version !== meta.version) await pull(remote);
    if (state.status !== 'saved') { state.status = 'saved'; tell(); }
  }
  let timer = 0; const later = () => { clearTimeout(timer); timer = setTimeout(sync, 1000); };
  /* Local save. Marks the copy as unsent in the same step. */
  async function save(project) {
    await store('readwrite', s => { const request = s.get('cloud'); request.onsuccess = () => { if (request.result) s.put({ ...request.result, dirty:true, edit:uid() }, 'cloud'); }; return s.put({ version:4, ...project }, 'current'); });
    channel?.postMessage('saved'); if (state.name) { state.status = 'sending'; later(); }
  }
  async function enter(path, data) { state.name = (await call(path, { method:'POST', data })).name; await sync(); tell(); }
  async function leave() { await sync(); await call('logout', { method:'POST', data:{} }); state.name = ''; state.status = 'local'; await store('readwrite', s => s.delete('cloud')); tell(); }
  async function start() {
    try { state.name = (await call('me')).name; } catch (error) { if (error.code !== 'signed-out') { state.name = (await read('cloud').catch(() => null))?.name || ''; state.status = state.name ? 'offline' : 'local'; } }
    tell(); if (state.name) await sync();
    setInterval(() => { if (state.name && !document.hidden) sync(); }, 20000); document.addEventListener('visibilitychange', () => { if (state.name && !document.hidden) sync(); }); addEventListener('online', () => { if (state.name) sync(); });
  }
  const label = () => ({ local:'נשמר בדפדפן הזה', saved:'נשמר בענן', sending:'שולח לענן…', offline:'נשמר כאן. אין כרגע חיבור לענן, וננסה שוב לבד.' })[state.status];
  return { state, call, enter, leave, start, sync, save, unpack, label, watch:run => watchers.push(run), before:() => read('before-cloud') };
})();
