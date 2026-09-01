/**
 * A browser smoke test for the built game.
 *
 *   node unknown/build.mjs && node unknown/smoke.mjs
 *
 * The Jest suite proves every environment is solvable; this proves every
 * environment can be *drawn*, which is a different thing and has its own ways
 * of going wrong — a prop the renderer has no painter for, a scene that throws
 * on the first frame, a hit box that ends up off screen.
 *
 * Pass `--shots <dir>` to save a picture of each environment. Reviewing those
 * is the only way to catch the failure this game is most prone to: a scene
 * that renders without error and is unreadable.
 */

import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const shotsAt = process.argv.indexOf('--shots');
const shots = shotsAt > -1 ? process.argv[shotsAt + 1] : null;
const file = 'file://' + resolve('unknown/dist/unknown.html');
const TOTAL = 21;

if (shots) await mkdir(shots, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium',
});
const problems = [];

for (let n = 1; n <= TOTAL; n++) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (e) => problems.push(`environment ${n}: ${e}`));
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(`environment ${n}: ${m.text()}`);
  });
  await page.goto(`${file}?trace=1&env=${n}`);
  await page.waitForTimeout(300);

  // Something has to be on screen. A scene that draws nothing at all is the
  // one failure a screenshot review would sail straight past. The threshold is
  // low because it has to clear the first room, which is one door in a void
  // and is supposed to be.
  const ink = await page.evaluate(() => {
    const c = document.querySelector('canvas');
    if (!c) return 0;
    const ctx = c.getContext('2d');
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let lit = 0;
    for (let i = 0; i < d.length; i += 4 * 11) if (d[i] > 90) lit++;
    return lit;
  });
  if (ink < 60) problems.push(`environment ${n}: almost nothing was drawn (${ink})`);

  if (shots) await page.screenshot({ path: resolve(shots, `env-${String(n).padStart(2, '0')}.png`) });
  await page.close();
}

/*
 * The first three environments, played the way a person plays them: real
 * clicks at real pixels, no back door into the session.
 *
 * These coordinates are worked out from the layout rules — the top of a thing
 * is for looking at, the middle for opening or marking, the bottom for picking
 * up — so if the layout maths drifts, this fails. Which is the point: the Jest
 * suite proves the puzzles are solvable in principle, and this proves they are
 * solvable with a mouse.
 */
const script = [
  ['001 open the door', 640, 400],
  ['001 step through', 640, 368],
  ['002 open the window', 921, 340],
  ['002 close it again', 921, 340],
  ['002 step through', 435, 368],
  ['003 take the pencil', 307, 630],
  ['003 mark the table', 640, 550],
  ['003 put the pencil down', 89, 742],
  ['003 step through', 1024, 368],
];

const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('pageerror', (e) => problems.push(`while playing: ${e}`));
await page.goto(file);
await page.waitForTimeout(300);
for (const [what, x, y] of script) {
  await page.mouse.click(x, y);
  await page.waitForTimeout(140);
  void what;
}
await page.waitForTimeout(200);
const reached = await page.evaluate(() => {
  const raw = window.localStorage.getItem('unknown.save.v1');
  return raw ? JSON.parse(raw).index : -1;
});
if (reached !== 3) {
  problems.push(
    `playing: expected to reach environment 004 (index 3), got index ${reached}. ` +
      'Either a hit box moved or a rule changed.',
  );
}
await page.close();

await browser.close();

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`unknown: ${TOTAL} environments render, and the first three can be played.`);
