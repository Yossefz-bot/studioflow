/* Brings the daily "Hayom Yom" and the weather. The last good answer is kept, so a short disconnection is not noticed. */
const StudioFeeds = (() => {
  const API = window.STUDIO_API || 'https://studioflow-api.yosefyitzchaqzehavi.workers.dev/api/', local = /^https?:$/.test(location.protocol);
  const memory = { get:key => { try { return JSON.parse(localStorage.getItem(`studioflow-${key}`)); } catch { return null; } }, set:(key, value) => { try { localStorage.setItem(`studioflow-${key}`, JSON.stringify(value)); } catch {} } };
  /* Straight to the server; when that address is filtered, through the site itself. */
  async function get(path, options = {}) {
    try { return await fetch(API + path, { ...options, credentials:'omit', signal:AbortSignal.timeout?.(20000) }); }
    catch (error) { if (!local) throw error; return fetch(`/api/${path}`, { ...options, signal:AbortSignal.timeout?.(20000) }); }
  }
  const json = async path => { const answer = await get(path); if (!answer.ok) throw new Error(answer.status); return answer.json(); };
  let settings = StudioLive.DEFAULTS, report = () => {}, hayom = memory.get('hayom') || {}, busy = false, again = false;
  const placeOf = s => `${Number(s.lat).toFixed(1)},${Number(s.lon).toFixed(1)}`;
  const savedWeather = () => { const saved = memory.get('weather'); return saved?.place === placeOf(settings) && Array.isArray(saved.hours) ? saved : null; };
  async function refresh() {
    if (busy) { again = true; return; } busy = true;
    const today = StudioLive._test.civilDay(new Date(), settings.tz), saved = savedWeather(), place = placeOf(settings); let changed = false;
    StudioLive.setFeeds({ hayom, weather:saved?.hours || [] });
    for (const day of [today, today + 1, today + 2]) if (!hayom[day]) try { const { text, credit } = await json(`hayom?day=${day}`); if (text) { hayom[day] = `${text}\n(${credit})`; changed = true; } } catch {}
    hayom = Object.fromEntries(Object.entries(hayom).filter(([day]) => Math.abs(day - today) < 5)); memory.set('hayom', hayom);
    if (!saved || Date.now() - saved.at > 45 * 60000) try { const [lat, lon] = place.split(','), { hours } = await json(`weather?lat=${lat}&lon=${lon}`); if (Array.isArray(hours)) { memory.set('weather', { place, hours, at:Date.now() }); changed = true; } } catch {}
    StudioLive.setFeeds({ hayom, weather:savedWeather()?.hours || [] }); busy = false;
    if (changed) report(); if (again) { again = false; refresh(); }
  }
  let last = '', timer = 0;
  /* Called whenever settings change; only a new place asks the server again. */
  function follow(value, changed) {
    settings = { ...StudioLive.DEFAULTS, ...value }; if (changed) report = changed;
    const place = placeOf(settings) + settings.tz; if (place !== last) { last = place; refresh(); }
    timer ||= setInterval(refresh, 10 * 60000);
  }
  return { get, follow, refresh };
})();
