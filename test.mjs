/* Checks the live data engine without any dependency. Run: node test.mjs */
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const Live = new Function(`${readFileSync(new URL('./live.js', import.meta.url), 'utf8')};return StudioLive`)();
const place = (name, more = {}) => { const c = Live.CITIES.find(x => x.name === name); return { ...Live.DEFAULTS, ...c, city:name, ...more }; }, at = (time, settings) => Live.values(new Date(time), settings);
const day = at('2026-12-23T12:00:00+02:00', place('צפת'));
assert.deepEqual([day['סוף זמן קריאת שמע'], day['חצות היום'], day['שקיעה'], day['צאת הכוכבים']], ['09:02', '11:37', '16:41', '17:09']);
assert.deepEqual([day['תאריך עברי'], day['פרשת השבוע'], day['תהילים יומי'], day['ספר המצוות']], ['י״ג טבת תשפ״ז', 'ויחי', 'ס״ט־ע״א', 'מצוות לא תעשה רפ״ח']);
assert.equal(at('2026-12-23T16:39:00+02:00', place('צפת'))['תאריך עברי'], 'י״ג טבת תשפ״ז'); assert.equal(at('2026-12-23T16:44:00+02:00', place('צפת'))['תאריך עברי'], 'י״ד טבת תשפ״ז', 'the date changes at sunset');
assert.equal(at('2026-12-23T16:44:00+02:00', place('צפת', { nightDate:false }))['תאריך עברי'], 'י״ג טבת תשפ״ז');
assert.equal(at('2026-12-26T16:00:00+02:00', place('ירושלים'))['פרשת השבוע'], 'ויחי'); assert.equal(at('2026-12-26T18:00:00+02:00', place('ירושלים'))['פרשת השבוע'], 'שמות', 'the portion changes after Shabbat');
assert.equal(at('2027-04-24T12:00:00+03:00', place('ירושלים'))['גבורות'], 'מוריד הטל');
assert.equal(at('2027-04-25T12:00:00+03:00', place('ירושלים', { nightDate:false }))['ספירת העומר'].startsWith('היום 3 לעומר'), true);
assert.match(at('2026-07-01T12:00:00+03:00', place('ירושלים'))['שעון 770'], /5:00 AM/); assert.equal(at('2026-07-01T12:00:00-04:00', place('ניו יורק (ברוקלין)'))['שעה'], '12:00');
const next = at('2026-12-23T12:00:00+02:00', place('ירושלים', { events:[{ title:'ערבית', time:'19:00' }, { title:'מנחה', time:'13:15' }] })); assert.deepEqual([next['האירוע הבא'], next['זמן עד האירוע הבא']], ['מנחה', '1:15 שעות']);
Live.setExternal({ info:{ text:'שלום' }, rows:[{ a:'x', b:1 }] }); const outside = at('2026-12-23T12:00:00+02:00', place('ירושלים')); assert.deepEqual([outside['info.text'], outside.rows], ['שלום', 'x | 1']);
assert.equal(Live.resolve('{שקיעה} {לא קיים}', day), '16:41 {לא קיים}');
console.log('PASS live data');
