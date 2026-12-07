// Screenshot baselines for this app's icon-heavy screens (Kit v2 icons). Compares each screen with
// test/icons-baseline/<name>.png and fails on a visible change; --update writes new baselines.
//   node scripts/icons-baseline.mjs            compare
//   node scripts/icons-baseline.mjs --update   accept the current look as the baseline
// Deterministic: fixed clock, mocked data, fonts loaded, animations finished. 390x844 at DPR 3.
// Feeling: index.html from this checkout over file://, every other request aborted (no circle Worker, no paul-hub),
// service workers blocked. Fake timers paused at a fixed time (app timers only run in settle()), Math.random seeded,
// time zone and locale pinned. The data is made up: a month of entries and two circles of invented people.
import { createRequire } from 'node:module';
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(resolve(ROOT, 'package.json'));
const tryReq = (m) => { for (const p of [resolve(ROOT, 'design/v4/tools'), ROOT, resolve(ROOT, '../morning'), resolve(ROOT, '../kitchen'), resolve(ROOT, '../todo'), 'C:/Users/Admin/Desktop/PAUL AGENTS/morning', 'C:/Users/Admin/Desktop/PAUL AGENTS/kitchen']) { try { return createRequire(resolve(p, 'package.json'))(m); } catch {} } throw new Error('cannot find ' + m); };
const { chromium } = tryReq('playwright');
const { PNG } = tryReq('pngjs');
const UPDATE = process.argv.includes('--update');
const DIR = resolve(ROOT, 'test/icons-baseline');
mkdirSync(resolve(DIR, '_diff'), { recursive: true });

// A pixel counts as changed when a channel moves more than 24/255; a screen fails past 0.1 %.
const THRESH = 24, MAX = 0.001;
function compare(name, buf) {
  const file = resolve(DIR, name + '.png');
  if (UPDATE || !existsSync(file)) { writeFileSync(file, buf); return { name, status: UPDATE ? 'updated' : 'new baseline' }; }
  const a = PNG.sync.read(readFileSync(file)), b = PNG.sync.read(buf);
  if (a.width !== b.width || a.height !== b.height) return { name, status: 'FAIL', why: `size ${b.width}x${b.height} vs ${a.width}x${a.height}` };
  const d = new PNG({ width: a.width, height: a.height });
  let n = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    const diff = Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]), Math.abs(a.data[i + 2] - b.data[i + 2]));
    const hit = diff > THRESH; if (hit) n++;
    d.data[i] = hit ? 255 : b.data[i] * 0.3; d.data[i + 1] = hit ? 0 : b.data[i + 1] * 0.3; d.data[i + 2] = hit ? 80 : b.data[i + 2] * 0.3; d.data[i + 3] = 255;
  }
  const share = n / (a.width * a.height);
  if (share > MAX) { writeFileSync(resolve(DIR, '_diff', name + '.png'), PNG.sync.write(d)); return { name, status: 'FAIL', why: `${(share * 100).toFixed(2)} % of pixels changed (diff in test/icons-baseline/_diff/)` }; }
  return { name, status: 'ok', why: n ? `${n} px within tolerance` : '' };
}

// ---- fill in for this app ----
const URL0 = pathToFileURL(resolve(ROOT, 'index.html')).href;
const DAY = '2026-12-07T15:00:00', NIGHT = '2026-12-07T22:30:00';   // a Monday afternoon; the same evening after 21:00 (late)

// Runs in the page, before the app: a made-up month, relative to the (fake) clock.
function seed() {
  let s = 20261207;   // Math.random, seeded (the scene scatters its pieces with it)
  Math.random = () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { Object.defineProperty(Notification, 'permission', { get: () => 'default', configurable: true }); } catch (e) {}   // a phone never asked: shows "Get check-ins"
  if (localStorage.getItem('feeling.v1')) return;
  const NOW = Date.now(), pad = (n) => String(n).padStart(2, '0');
  const key = (ts) => { const d = new Date(ts - 4 * 3600e3); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const cal = (n) => { const d = new Date(NOW); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const at = (n, h) => { const d = new Date(NOW); d.setDate(d.getDate() - n); d.setHours(h, 10, 0, 0); return d.getTime(); };
  const TODAY = key(NOW);
  const LINES = [[33, 10, 4, 'Sunny walk along the canal.'], [30, 21, 3, 'Quiet evening, read a bit.'], [27, 9, 4, 'Nice walk this morning.'],
    [25, 20, 3, 'Work was fine.'], [23, 21, 4, 'Cooked dinner, felt calm.'], [20, 19, 3, 'Normal day.'], [20, 8, 5, 'Woke up rested for once.'],
    [17, 12, 4, 'Good call with my brother.'], [14, 13, 4, 'Session today. Lighter afterwards.'],
    [13, 21, 2, 'Could not sleep again, the deadline at work keeps going round in my head.', 1],
    [12, 22, 6, 'Argument about the move. I said things I did not mean.'], [11, 9, 3, 'Tired. Slept badly.'],
    [10, 20, 1, 'Worst evening in weeks. Work email at 21:00 and I just froze.', 1], [9, 18, 3, ''], [8, 12, 4, 'Lunch outside with a friend.'],
    [6, 21, 2, 'The move again. Too many boxes and no sleep.'], [5, 14, 5, 'Long run by the river, felt properly free.'],
    [4, 21, 2, 'Deadline moved forward. Sleep is a mess.', 1], [3, 8, 3, 'Grey morning.'], [3, 19, 4, 'Football, good to get out.'],
    [2, 10, 4, 'Breakfast with friends, laughed a lot.'], [1, 9, 4, 'Slow coffee, the cat on my lap.'], [1, 20, 3, 'Okay day, a bit flat.'],
    [0, 9, 4, 'Coffee on the porch before work.'], [0, 12, 2, 'Meeting ran long and my head is buzzing. I freeze when they ask me things on the spot.', 1], [0, 14, 3, '']];
  const entries = LINES.map(([d, h, m, t, b], i) => { const ts = at(d, h); const e = { id: 'e' + i, ts, day: key(ts), mood: m, text: t, edited: 0 }; if (b) e.bring = true; return e; });
  const days = (l) => Object.fromEntries(l.map(([a, m]) => [key(NOW - a * 864e5), m]));
  const circles = [
    { name: 'Pat', code: 'tidepool', id: 'p1', seen: NOW - 60e3, cheers: [], members: [
      { id: 'm1', name: 'Sam', place: 'hawaii', days: days([[1, 5], [2, 4], [3, 4], [5, 3], [6, 5]]), updated: '2' },
      { id: 'm2', name: 'Jo', place: 'campo', days: days([[0, 4], [1, 3], [2, 2], [4, 4], [6, 3]]), status: 'mate on the porch', statusDay: TODAY, updated: '3' },
      { id: 'm3', name: 'Kai', place: 'tokyo', days: days([[0, 3], [3, 6], [4, 2]]), updated: '1' } ] },
    { name: 'Pat', code: 'emberly', id: 'p2', seen: NOW - 60e3, members: [
      { id: 'm4', name: 'Robin', place: 'hearth', days: days([[0, 5], [1, 4], [2, 5], [3, 1], [5, 4], [6, 4]]), status: 'tea and rain', statusDay: TODAY, updated: '4' },
      { id: 'm5', name: 'Lee', place: 'keywest', days: days([[0, 2], [2, 3]]), updated: '1' } ],
      cheers: [{ from: 'm4', name: 'Robin', word: 'Proud of you', day: TODAY }] } ];
  localStorage.setItem('feeling.v1', JSON.stringify({ entries, sessions: [key(at(14, 13))], lastExport: NOW - 40 * 864e5, draft: null, circles, statusTo: [],
    status: { day: TODAY, text: 'slow day' }, checkins: { on: false, askedHome: 0 }, cheersSent: { day: TODAY, to: { 'emberly:m4': 1 } },
    nextSession: { next: { title: 'Session', kind: 'psychologist', date: cal(1), time: '12:45' }, at: NOW } }));
  for (const [k, v] of [['feeling.sat', '1'], ['feeling.docksound', '1'], ['feeling.rain', '0'], ['feeling.opens', '5']]) localStorage.setItem(k, v);
}

const errors = [];
// open(browser, screen) -> page at the app with mocked data and a fixed clock.
async function open(browser, s = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, serviceWorkers: 'block',
    timezoneId: 'Europe/Amsterdam', locale: 'en-GB', reducedMotion: 'no-preference', colorScheme: 'light' });
  await ctx.route(() => true, (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${s.name}: ${e.message}`));
  page.on('dialog', (d) => d.dismiss());
  const t = new Date(s.at || DAY);
  await page.clock.install({ time: t });
  await page.clock.pauseAt(t);
  await page.addInitScript(seed);
  await page.goto(`${URL0}?place=${s.place || 'dock'}&sky=${s.sky || 'day'}`, { waitUntil: 'load' });
  await settle(page, 2400);   // past the launch veil (load + 400 ms + two frames), before the first bottle speaks (2.5 s)
  return page;
}
// Let the app's own timers run (the clock is paused otherwise); the browser paints in real time.
async function settle(page, ms) { await page.clock.runFor(ms); await page.waitForTimeout(150); }
const tab = async (page, name) => { await page.click(`nav button[data-tab="${name}"]`); await settle(page, 900); };

// Each screen: a name and how to get there from a fresh page.
const SCREENS = [
  { name: 'today-dock-day', go: async () => {} },
  { name: 'today-dock-night', at: NIGHT, sky: 'night', go: async () => {} },
  { name: 'day-sheet', go: async (page) => { await page.click('#earlier'); await settle(page, 800); } },
  { name: 'history-dock', go: async (page) => { await tab(page, 'history'); } },
  { name: 'history-tokyo', place: 'tokyo', go: async (page) => { await tab(page, 'history'); await page.evaluate(() => document.querySelector('.filterrow').scrollIntoView({ block: 'center' })); await settle(page, 300); } },
  { name: 'export', go: async (page) => { await tab(page, 'export'); await page.evaluate(() => window.scrollTo(0, 280)); await settle(page, 300); } },
  { name: 'circle-sheet', go: async (page) => { await tab(page, 'export'); await page.click('#circle-tile'); await settle(page, 900); } },
  { name: 'sit', go: async (page) => {   // a long press on the open water (a spot with no control on it)
    const pt = await page.evaluate(() => {
      const bad = 'nav, textarea, button, input, a, .entry, .moods, .sheet, .pill, #strip, #bottles, .saverow, .voice, .entry-glass, .headrow, #session-card';
      for (let y = innerHeight - 110; y > innerHeight * 0.55; y -= 12) for (let x = 30; x < innerWidth - 30; x += 30) { const e = document.elementFromPoint(x, y); if (e && !e.closest(bad)) return { x, y }; }
      return { x: 195, y: innerHeight - 120 };
    });
    await page.mouse.move(pt.x, pt.y); await page.mouse.down(); await settle(page, 700); await page.mouse.up(); await settle(page, 1800);
    await page.click('#dock-sound'); await settle(page, 500);   // sound off: the quieter state of the toggle
  } },
];
// ------------------------------

const browser = await chromium.launch();
const results = [];
for (const s of SCREENS) {
  const page = await open(browser, s);
  await s.go(page);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  results.push(compare(s.name, await page.screenshot({ animations: 'disabled', caret: 'hide' })));
  await page.context().close();
}
await browser.close();
for (const e of errors) console.log('page error  ' + e);
for (const r of results) console.log(`${r.status.padEnd(12)} ${r.name} ${r.why || ''}`);
const bad = results.filter((r) => r.status === 'FAIL').length + errors.length;
console.log(bad ? `${bad} screen(s) changed` : 'icon screens match their baselines');
process.exit(bad ? 1 : 0);
