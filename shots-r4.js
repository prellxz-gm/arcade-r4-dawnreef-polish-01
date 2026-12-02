// Screenshot + real-play verification for arcade-r4-dawnreef-polish-01.
// Serves game/ on localhost, captures the 4 staged shots, then plays the
// real game (no demo params) until game over and verifies R restarts it.
const { chromium } = require('/home/hatch/workspace/tools/makefun-tools/node_modules/playwright-core');
const http = require('http');
const fs = require('fs');
const path = require('path');

const GAME_DIR = '/home/hatch/workspace/makefun/best-arcade-game-20261201-2000/arcade-r4-dawnreef-polish-01/game';
const SHOT_DIR = '/home/hatch/workspace/makefun/best-arcade-game-20261201-2000/arcade-r4-dawnreef-polish-01/screenshots';
const SHELL = '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  let fp = path.join(GAME_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!fp.startsWith(GAME_DIR) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
    res.writeHead(404); res.end('nf'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
  fs.createReadStream(fp).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(8931, r));
  const browser = await chromium.launch({ executablePath: SHELL, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
  const errors = [];
  const failedReqs = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('requestfailed', (r) => failedReqs.push(r.url()));
  page.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1:8931') && !r.url().startsWith('http://localhost:8931')) failedReqs.push('external: ' + r.url()); });

  const shots = [
    ['1-cover.jpg', '/?shot=cover'],
    ['2-dash.jpg', '/?shot=dash'],
    ['3-dive.jpg', '/?shot=dive'],
    ['4-gameover.jpg', '/?demo=over&score=2710'],
  ];
  for (const [name, q] of shots) {
    await page.goto('http://127.0.0.1:8931' + q, { waitUntil: 'load' });
    await page.waitForTimeout(700);
    const buf = await page.screenshot({ type: 'jpeg', quality: 88, clip: { x: 0, y: 0, width: 1280, height: 720 } });
    fs.writeFileSync(path.join(SHOT_DIR, name), buf);
    console.log(name, buf.length, 'bytes');
  }

  // Real play: no params. Wiggle toward sparks, wait for game over, press R.
  await page.goto('http://127.0.0.1:8931/', { waitUntil: 'load' });
  await page.waitForTimeout(500);
  const t0 = Date.now();
  let overAt = null, restarted = false, finalState = null, overScore = 0;
  // Steer with mouse toward the middle of the screen so sparks get collected,
  // and let the eels come to the moth.
  await page.mouse.move(640, 360);
  while (Date.now() - t0 < 90000) {
    const st = await page.evaluate(() => window.__game && window.__game.state());
    if (!st) { console.log('NO __game HOOK'); break; }
    finalState = st;
    if (st.phase === 'over') {
      overAt = ((Date.now() - t0) / 1000).toFixed(1);
      overScore = st.score;
      console.log('GAME OVER at', overAt, 's — score', st.score, 'wave', st.wave, 'sparks', st.sparksCollected);
      break;
    }
    // Gentle mouse steering in a slow circle to collect sparks and meet eels.
    const t = (Date.now() - t0) / 1000;
    await page.mouse.move(640 + Math.cos(t * 0.7) * 320, 360 + Math.sin(t * 0.9) * 160);
    await page.waitForTimeout(500);
  }
  if (overAt) {
    await page.keyboard.press('KeyR');
    await page.waitForTimeout(600);
    const st2 = await page.evaluate(() => window.__game.state());
    // Score may already be >0: the moth collects sparks in the 600 ms after
    // the restart. Restart proves out via phase + full hearts + a score far
    // below the game-over score.
    restarted = st2.phase === 'play' && st2.hearts === 3 && st2.wave === 1 && st2.score < overScore;
    console.log('R RESTART:', restarted, JSON.stringify(st2));
  } else {
    console.log('NO GAME OVER in 90s; last state:', JSON.stringify(finalState));
  }
  console.log('CONSOLE ERRORS:', errors.length, JSON.stringify(errors));
  console.log('FAILED/EXTERNAL REQUESTS:', failedReqs.length, JSON.stringify(failedReqs));
  await browser.close();
  server.close();
})().catch((e) => { console.error('HARNESS FAIL', e); process.exit(1); });
