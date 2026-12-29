/**
 * Finestre di setup libere (fork cellogt1-web, 29/12/2026): ogni finestra `.dialog` con una
 * `<header>` diventa spostabile (trascinando il titolo) e ridimensionabile (maniglia in basso a
 * destra), ricorda posizione e dimensione, e non blocca più il gioco (lo sfondo scuro sparisce:
 * si continua a scrivere e a vedere l'output). Doppio clic sul titolo: torna com'era.
 *
 * Non tocca i componenti: un MutationObserver riconosce le finestre quando si aprono, così vale
 * anche per quelle che verranno. Il nome con cui si ricorda una finestra è il suo
 * aria-labelledby o aria-label.
 */

export interface Geometria {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Geometrie = Record<string, Geometria>;

export interface FloatingIo {
  load(): Promise<Geometrie>;
  save(g: Geometrie): Promise<void> | void;
}

const MIN_W = 320;
const MIN_H = 180;
let zTop = 10100;

const idOf = (d: HTMLElement) =>
  d.getAttribute('aria-labelledby') || d.getAttribute('aria-label') || '';

/** Tiene la finestra tutta dentro la finestra del client (e non più grande di lei). */
export function clamp(g: Geometria, vw: number, vh: number): Geometria {
  const w = Math.min(Math.max(MIN_W, g.w), vw);
  const h = Math.min(Math.max(MIN_H, g.h), vh);
  return {
    w,
    h,
    x: Math.min(Math.max(g.x, 0), vw - w),
    y: Math.min(Math.max(g.y, 0), vh - h),
  };
}

export function installFloatingDialogs(io: FloatingIo): () => void {
  let geo: Geometrie = {};
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  const ready = io
    .load()
    .then((g) => (geo = g))
    .catch(() => (geo = {}));
  const done = new WeakSet<HTMLElement>();

  const persist = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => void io.save(geo), 400);
  };

  const apply = (d: HTMLElement, g: Geometria) => {
    const c = clamp(g, window.innerWidth, window.innerHeight);
    Object.assign(d.style, {
      inset: 'auto',
      margin: '0',
      boxSizing: 'border-box',
      transform: 'none',
      maxWidth: 'none',
      maxHeight: 'none',
      left: `${c.x}px`,
      top: `${c.y}px`,
      width: `${c.w}px`,
      height: `${c.h}px`,
    });
  };

  const current = (d: HTMLElement): Geometria => {
    const r = d.getBoundingClientRect();
    // getBoundingClientRect è già scalato dallo zoom dell'interfaccia: riporto in px CSS
    const z = d.offsetWidth ? r.width / d.offsetWidth : 1;
    return { x: r.left / z, y: r.top / z, w: d.offsetWidth, h: d.offsetHeight };
  };

  const enhance = (d: HTMLElement) => {
    if (done.has(d)) return;
    const header = d.querySelector(':scope > header') as HTMLElement | null;
    const id = idOf(d);
    if (!header || !id) return;
    done.add(d);
    // niente sfondo scuro: il gioco resta usabile
    const bd = d.previousElementSibling as HTMLElement | null;
    if (bd?.classList.contains('backdrop')) bd.style.display = 'none';
    d.removeAttribute('aria-modal');
    d.style.overflow = 'hidden';
    // maniglia per ridimensionare, nell'angolo in basso a destra
    const grip = document.createElement('div');
    grip.className = 'fork-grip';
    grip.title = 'Trascina per ridimensionare';
    Object.assign(grip.style, {
      position: 'absolute',
      right: '0',
      bottom: '0',
      width: '16px',
      height: '16px',
      cursor: 'nwse-resize',
      zIndex: '1',
      background:
        'linear-gradient(135deg, transparent 50%, var(--text-dim) 50%, var(--text-dim) 58%, transparent 58%, transparent 70%, var(--text-dim) 70%, var(--text-dim) 78%, transparent 78%)',
      opacity: '0.6',
    });
    d.appendChild(grip);
    grip.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const start = current(d);
      const z = d.offsetWidth ? d.getBoundingClientRect().width / d.offsetWidth : 1;
      const sx = e.clientX;
      const sy = e.clientY;
      const move = (ev: PointerEvent) =>
        apply(d, {
          ...start,
          w: start.w + (ev.clientX - sx) / z,
          h: start.h + (ev.clientY - sy) / z,
        });
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        geo[id] = current(d);
        persist();
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });
    d.style.zIndex = String(++zTop);
    header.style.cursor = 'move';
    header.style.userSelect = 'none';
    header.title ||= 'Trascina per spostare · doppio clic per rimetterla com’era';
    // posizione esplicita da subito (quella ricordata, o quella di partenza della finestra),
    // così l'angolo di ridimensionamento non la ricentra
    void ready.then(() =>
      requestAnimationFrame(() => d.isConnected && apply(d, geo[id] ?? current(d))),
    );

    d.addEventListener('pointerdown', () => (d.style.zIndex = String(++zTop)), true);

    header.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || (e.target as HTMLElement).closest('button, input, select, a')) return;
      e.preventDefault();
      const start = current(d);
      const z = d.offsetWidth ? d.getBoundingClientRect().width / d.offsetWidth : 1;
      const sx = e.clientX;
      const sy = e.clientY;
      apply(d, start);
      const move = (ev: PointerEvent) =>
        apply(d, {
          ...start,
          x: start.x + (ev.clientX - sx) / z,
          y: start.y + (ev.clientY - sy) / z,
        });
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        geo[id] = current(d);
        persist();
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });

    header.addEventListener('dblclick', (e) => {
      if ((e.target as HTMLElement).closest('button, input, select, a')) return;
      for (const p of [
        'inset',
        'margin',
        'max-width',
        'max-height',
        'left',
        'top',
        'width',
        'height',
      ])
        d.style.removeProperty(p);
      delete geo[id];
      persist();
      requestAnimationFrame(() => apply(d, current(d)));
    });
  };

  const scan = (root: ParentNode) => {
    root.querySelectorAll<HTMLElement>('.dialog[role="dialog"]').forEach(enhance);
  };
  scan(document);
  const obs = new MutationObserver((muts) => {
    for (const m of muts)
      m.addedNodes.forEach((n) => {
        if (!(n instanceof HTMLElement)) return;
        if (n.matches('.dialog[role="dialog"]')) enhance(n);
        else scan(n);
      });
  });
  obs.observe(document.body, { childList: true, subtree: true });
  return () => obs.disconnect();
}

/** La finestra in cui sta l'elemento (per non mandare al gioco i tasti premuti lì). */
export const inDialog = (el: EventTarget | null) =>
  el instanceof Element && !!el.closest('[role="dialog"]');
