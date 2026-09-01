/**
 * Wiring.
 *
 * There is no menu, no title card, no prompt and no instructions. The first
 * environment simply appears. Everything a player can do is done by pointing
 * at the world, with three exceptions in the corners of the screen — a mark
 * for the notebook, a mark to start the environment again, and a mark that
 * appears once there is somewhere to go back to.
 *
 * None of the three is labelled. They are small, they are always in the same
 * place, and a player who never finds them can still finish the game.
 */

import { Session } from './session';
import { Notebook } from './notebook';
import { Sound } from './audio';
import { render } from './render';
import { hit } from './layout';
import { PALETTE } from './palette';
import type { Channel } from '../engine/verbs';
import type { Box } from './props';
import type { PropLayout } from './layout';

const params = new URLSearchParams(window.location.search);
const tracing = params.get('trace') === '1' || params.get('playtest') === '1';

const session = new Session(tracing);

/*
 * Jumping straight to an environment, for playtest sessions only. Gated on
 * the trace flag so that it cannot become a walkthrough: a player who found
 * this in a URL would be skipping the only thing the game has to offer.
 */
if (tracing) {
  const jump = Number(params.get('env'));
  if (Number.isFinite(jump) && jump >= 1 && jump <= session.total) session.enter(jump - 1);
}
const sound = new Sound();
if (session.bellSpent) sound.markBellSpent();

const notebook = new Notebook();
const canvas = document.createElement('canvas');
canvas.className = 'scene';

const root = document.getElementById('app') ?? document.body;
root.append(canvas, notebook.root);

const marks = document.createElement('div');
marks.className = 'marks';
const markNotebook = mark('notes');
const markReset = mark('again');
const markIndex = mark('back');
marks.append(markIndex, markReset, markNotebook);
root.append(marks);

function mark(kind: string): HTMLButtonElement {
  const b = document.createElement('button');
  b.className = `mark mark-${kind}`;
  // Nothing visible says what these do, but a screen reader user should not be
  // made to guess at an unlabelled button; the game's mystery is in the world,
  // not in whether you can find the controls.
  b.setAttribute('aria-label', kind);
  return b;
}

const indexPanel = document.createElement('div');
indexPanel.className = 'index-panel';
indexPanel.hidden = true;
root.append(indexPanel);

/* --- frame state --------------------------------------------------------- */

let hovered: { propId: string; channel: Channel } | null = null;
let layouts: PropLayout[] = [];
let exitBox: Box | null = null;
const recoil: Record<string, number> = {};
let traceFade = 0;
let failAt = 0;
let entered = performance.now();
let pointer = { x: -1, y: -1 };

function size(): { w: number; h: number } {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const ctx = canvas.getContext('2d');
  if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w, h };
}

let viewport = size();
window.addEventListener('resize', () => {
  viewport = size();
});

function frame(now: number): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { w, h } = viewport;

  for (const id of Object.keys(recoil)) {
    const v = (recoil[id] ?? 0) - 0.5;
    if (v <= 0) delete recoil[id];
    else recoil[id] = v;
  }
  traceFade = Math.max(0, traceFade - 0.012);

  const out = render(ctx, w, h, {
    spec: session.spec,
    state: session.state,
    hovered,
    recoil,
    traceFade,
    canLeave: session.canLeave(),
    time: (now - entered) / 1000,
  });
  layouts = out.layouts;
  exitBox = out.exitBox;

  if (session.state.failed && failAt === 0) {
    failAt = now;
    sound.fail();
  }
  if (failAt !== 0) {
    const t = Math.min(1, (now - failAt) / 1300);
    ctx.fillStyle = `rgba(0,0,0,${t})`;
    ctx.fillRect(0, 0, w, h);
    if (t >= 1) {
      failAt = 0;
      session.reset(true);
      entered = performance.now();
    }
  }

  markIndex.hidden = session.memory.cleared.length < 5;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* --- input --------------------------------------------------------------- */

canvas.addEventListener('pointermove', (e) => {
  pointer = { x: e.clientX, y: e.clientY };
  hovered = hit(layouts, pointer.x, pointer.y);
  canvas.style.cursor = hovered || overExit(pointer.x, pointer.y) ? 'pointer' : 'default';
});

function overExit(x: number, y: number): boolean {
  if (!exitBox || !session.canLeave()) return false;
  return x >= exitBox.x && x <= exitBox.x + exitBox.w && y >= exitBox.y && y <= exitBox.y + exitBox.h;
}

canvas.addEventListener('pointerdown', (e) => {
  sound.resume();
  if (session.state.failed) return;

  if (overExit(e.clientX, e.clientY)) {
    sound.leave();
    session.leave();
    entered = performance.now();
    return;
  }

  const target = hit(layouts, e.clientX, e.clientY);
  const before = session.state.word.length;
  const step = target ? session.act(target.propId, target.channel) : session.wait();

  if (step.refusal) {
    if (target) recoil[target.propId] = 6;
    sound.refuse();
    return;
  }
  if (step.emitted === null) return;

  traceFade = 1;
  const shrank = step.state.word.length < before;

  // The first time the ground shows the player their own speech, it is
  // announced by a sound used nowhere else, ever again.
  if (session.spec.trace && !session.bellSpent) {
    session.bellSpent = true;
    session.save();
    sound.firstTrace();
  } else if (shrank) {
    sound.cancel(step.emitted);
  } else {
    sound.verb(step.emitted);
  }

  if (step.justSolved) sound.listening();
});

markNotebook.addEventListener('click', () => notebook.toggle());
markReset.addEventListener('click', () => {
  session.reset(true);
  entered = performance.now();
});
markIndex.addEventListener('click', () => {
  indexPanel.hidden = !indexPanel.hidden;
  if (!indexPanel.hidden) buildIndex();
});

window.addEventListener('keydown', (e) => {
  if (notebook.isOpen && e.key !== 'Escape') return;
  if (e.key === 'Escape') notebook.isOpen ? notebook.toggle() : (indexPanel.hidden = true);
  if (e.key === 'r' || e.key === 'R') {
    session.reset(true);
    entered = performance.now();
  }
});

/**
 * Somewhere to go back to.
 *
 * A column of the numbers the player has already read, with nothing else on
 * it — no names, no ticks, no completion count. It exists because two
 * environments cannot be finished without something fetched from an earlier
 * one, and a dead end would be a broken promise rather than a puzzle.
 */
function buildIndex(): void {
  indexPanel.textContent = '';
  for (const entry of session.visitable) {
    const b = document.createElement('button');
    b.className = 'index-entry';
    b.textContent = entry.plaque ?? '—';
    b.addEventListener('click', () => {
      session.enter(entry.index);
      entered = performance.now();
      indexPanel.hidden = true;
    });
    indexPanel.append(b);
  }
}

/* --- blind playtest ------------------------------------------------------- */

if (tracing) {
  const api = {
    log: () => session.log,
    summary: () => session.playtestSummary(),
    forget: () => session.forget(),
  };
  (window as unknown as Record<string, unknown>)['unknown'] = api;
  window.addEventListener('beforeunload', () => {
    try {
      window.localStorage.setItem('unknown.playtest.v1', JSON.stringify(session.log));
    } catch {
      /* the tester still has the console */
    }
  });
}

document.documentElement.style.setProperty('--ground', PALETTE.ground);
