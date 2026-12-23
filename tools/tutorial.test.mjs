// Plays the first-play tutorial in a real browser: hold GAS, steer, then drive between the first two buoys.
const G = page => page.evaluate(() => { const { S, gates } = __T(), g = gates[S.next], dx = g.p.x - S.x, dz = g.p.y - S.z, s = Math.sin(S.yaw), c = Math.cos(S.yaw);
  return { mode: S.mode, v: S.v, passed: S.passed, t: S.t, turn: Math.atan2(-dx * c + dz * s, dx * s + dz * c), step: TutorialKit.step() }; });
const mid = (page, id) => page.evaluate(id => { const r = document.getElementById(id).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, id);
let cdp = null, held = '';
async function hold(page, ...ids) { // the thumbs that are down now
  if (held === ids.join()) return; cdp ||= await page.context().newCDPSession(page);
  if (held) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); held = ids.join(); if (!ids.length) return;
  const pts = []; for (const [i, id] of ids.entries()) { pts.push({ ...await mid(page, id), id: i }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts }); } }
export default {
  name: 'Tidebreaker', orient: 'both',
  start: async page => { await page.waitForFunction(() => window.__tbBooted); await page.locator('#start').click(); },
  steps: [
    page => hold(page, 'tGas'),
    async (page, t) => { await hold(page, 'tGas', 'tRight'); await page.waitForTimeout(400); await t.shot('2b-steering'); },
    async (page, t) => { let n = 0; for (const a = Date.now(); Date.now() - a < 200000;) { const g = await G(page); if (g.passed) break;
        await hold(page, ...(g.v < 9 || Math.abs(g.turn) < .5 ? ['tGas'] : []), ...(g.turn > .08 ? ['tRight'] : g.turn < -.08 ? ['tLeft'] : [])); if (n++ === 25) await t.shot('3b-driving'); await page.waitForTimeout(60); }
      await hold(page); t.ok((await G(page)).passed === 1, 'the first mark counts'); },
  ],
  saves: { tidebreaker_howto: '1', tidebreaker_best: '182.4' },
  // reads the game's state; also draws a coarser sea, because these machines have no graphics card (well under one picture a second otherwise)
  patch: { 'index.html': s => s.replace('const keys={};\n', 'const keys={}; window.__T=()=>({S,gates});\n').replace("Math.min(window.devicePixelRatio||1, 1.75)", '0.4')
    .replace('textureWidth:512, textureHeight:512', 'textureWidth:64, textureHeight:64').replace('MAXT=1700, MAXB=1400', 'MAXT=150, MAXB=100').replace('shadowMap.enabled=true', 'shadowMap.enabled=false') },
  after: async (page, t) => t.ok(['race', 'countdown'].includes((await G(page)).mode), 'the race is on'),
  replay: page => page.locator('#lesson').click(),
  wait: 150000, settle: 3000,
};
