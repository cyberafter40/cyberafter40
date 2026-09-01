/**
 * The notebook.
 *
 * It is empty, it stays empty, and the game never writes in it. No discovered
 * symbols get filled in automatically, no rules are listed, nothing is ticked
 * off. Everything in it is the player's, including the parts that are wrong.
 *
 * There is a page to write on and a page to draw on, because half of what
 * there is to record here is a shape.
 */

const TEXT_KEY = 'unknown.notes.v1';
const SKETCH_KEY = 'unknown.sketch.v1';

export class Notebook {
  readonly root: HTMLDivElement;
  private readonly pad: HTMLTextAreaElement;
  private readonly sketch: HTMLCanvasElement;
  private drawing = false;
  private open = false;

  constructor() {
    this.root = document.createElement('div');
    this.root.className = 'notebook';
    this.root.hidden = true;

    this.pad = document.createElement('textarea');
    this.pad.className = 'notebook-text';
    this.pad.spellcheck = false;
    this.pad.value = read(TEXT_KEY) ?? '';
    this.pad.addEventListener('input', () => write(TEXT_KEY, this.pad.value));

    this.sketch = document.createElement('canvas');
    this.sketch.className = 'notebook-sketch';

    this.root.append(this.pad, this.sketch);
    this.bindSketch();
  }

  toggle(): void {
    this.open = !this.open;
    this.root.hidden = !this.open;
    if (this.open) {
      this.sizeSketch();
      this.pad.focus();
    }
  }

  get isOpen(): boolean {
    return this.open;
  }

  private sizeSketch(): void {
    const dpr = window.devicePixelRatio || 1;
    const r = this.sketch.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    const saved = read(SKETCH_KEY);
    this.sketch.width = Math.round(r.width * dpr);
    this.sketch.height = Math.round(r.height * dpr);
    const ctx = this.sketch.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#d6d2c8';
    if (saved) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, r.width, r.height);
      img.src = saved;
    }
  }

  private bindSketch(): void {
    const ctx = () => this.sketch.getContext('2d');
    const at = (e: PointerEvent) => {
      const r = this.sketch.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };
    this.sketch.addEventListener('pointerdown', (e) => {
      this.drawing = true;
      this.sketch.setPointerCapture(e.pointerId);
      const c = ctx();
      if (!c) return;
      const [x, y] = at(e);
      c.beginPath();
      c.moveTo(x, y);
    });
    this.sketch.addEventListener('pointermove', (e) => {
      if (!this.drawing) return;
      const c = ctx();
      if (!c) return;
      const [x, y] = at(e);
      c.lineTo(x, y);
      c.stroke();
    });
    const stop = () => {
      if (!this.drawing) return;
      this.drawing = false;
      try {
        write(SKETCH_KEY, this.sketch.toDataURL('image/png'));
      } catch {
        /* an over-large sketch is not worth an error the player cannot act on */
      }
    };
    this.sketch.addEventListener('pointerup', stop);
    this.sketch.addEventListener('pointerleave', stop);
    // Two fingers, or a right click, wipes the drawing page.
    this.sketch.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const c = ctx();
      if (!c) return;
      c.clearRect(0, 0, this.sketch.width, this.sketch.height);
      write(SKETCH_KEY, '');
    });
  }
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* the notes live for this sitting only */
  }
}
