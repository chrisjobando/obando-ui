import type { Playback } from './momentum.js';
import { motionEnabled, watchMotion } from './internal/motion.js';

type ReorderSettings = Playback & {
  move: (from: number, to: number) => void;
  dragging: (active: boolean) => void;
};

export function reorderMotion(list: HTMLOListElement, settings: ReorderSettings) {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  let releaseFrame: number | undefined;
  let lift: { row: HTMLElement; rate: number; animation: Animation } | undefined;
  let drag: {
    pointer: number; origin: number; from: number; to: number;
    rows: HTMLElement[]; boxes: DOMRect[];
  } | undefined;

  function clearLift() {
    if (!lift) return;
    lift.animation.cancel();
    lift.row.removeAttribute('data-raised');
    lift = undefined;
  }

  function raise(row: HTMLElement) {
    if (!settings.enabled || !motionEnabled(list)) return;
    const style = getComputedStyle(list);
    const rate = Number(style.getPropertyValue('--ob-order-motion'));
    if (!(rate > 0)) return;
    row.dataset.raised = '';
    const animation = row.animate([{ '--ob-elevation': 0 }, { '--ob-elevation': 1 }], {
      duration: 140 * rate, easing: style.getPropertyValue('--ob-ease'), fill: 'both'
    });
    lift = { row, rate, animation };
  }

  function landing() {
    if (!lift) return;
    const flight = lift;
    const { row, rate } = flight;
    const top = row.getBoundingClientRect().top;
    const elevation = getComputedStyle(row).getPropertyValue('--ob-elevation');

    // The keyed row moves immediately. Carry only its painted face from the
    // release point to its new slot (or back to its origin on cancellation).
    return () => {
      if (lift !== flight) return;
      if (!row.isConnected || !motionEnabled(list)) return clearLift();
      const offset = top - row.getBoundingClientRect().top;
      flight.animation.cancel();
      flight.animation = row.animate([
        { '--ob-elevation': elevation, '--ob-landing-y': `${offset}px` },
        { '--ob-elevation': 0, '--ob-landing-y': '0px' }
      ], { duration: 180 * rate, easing: 'cubic-bezier(.34, 0, .25, 1)', fill: 'both' });
      flight.animation.onfinish = () => { if (lift === flight) clearLift(); };
    };
  }

  function finish(dropped: boolean) {
    if (!drag) return;
    const { rows, pointer } = drag;
    const land = landing();
    drag = undefined;
    if (list.hasPointerCapture(pointer)) list.releasePointerCapture(pointer);
    list.removeAttribute('data-dragging');
    for (const row of rows) {
      row.style.removeProperty('translate');
      row.removeAttribute('data-held');
    }
    // Suppress FLIP through the DOM update for a previewed drop, never for Escape.
    const moved = dropped && settings.enabled;
    if (!moved) settings.dragging(false);
    if (moved || land) {
      releaseFrame = requestAnimationFrame(() => {
        releaseFrame = undefined;
        land?.();
        if (moved) settings.dragging(false);
      });
    }
  }

  function cancel() {
    finish(false);
  }

  list.addEventListener('pointerdown', event => {
    if (drag || !event.isPrimary || event.button !== 0 || !(event.target instanceof Element)) return;
    clearLift();
    const row = event.target.closest('button')?.closest('li');
    if (row?.firstElementChild !== event.target.closest('button')) return;
    if (!row) return;
    const rows = Array.from(list.querySelectorAll<HTMLLIElement>(':scope > li'));
    const from = rows.indexOf(row);
    if (from < 0) return;
    if (releaseFrame !== undefined) {
      cancelAnimationFrame(releaseFrame);
      releaseFrame = undefined;
    }
    drag = { pointer: event.pointerId, origin: event.clientY, from, to: from, rows, boxes: rows.map(item => item.getBoundingClientRect()) };
    list.setPointerCapture(event.pointerId);
    list.dataset.dragging = '';
    row.dataset.held = '';
    raise(row);
    settings.dragging(settings.enabled);
  }, options);

  list.addEventListener('pointermove', event => {
    if (!drag || drag.pointer !== event.pointerId) return;
    const { boxes, rows, from, origin } = drag;
    const offset = event.clientY - origin;
    const center = boxes[from].top + boxes[from].height / 2 + offset;
    const target = boxes.findIndex(box => center < box.bottom);
    const to = target === -1 ? rows.length - 1 : target;
    drag.to = to;
    rows[from].style.translate = `0 ${offset}px`;
    if (!settings.enabled || !motionEnabled(list)) return;
    // Measure once at pickup so animated neighbours never affect the drop index.
    const stride = boxes[from].height + (boxes.length > 1 ? boxes[1].top - boxes[0].bottom : 0);
    rows.forEach((item, i) => {
      if (i === from) return;
      const shift = i > from && i <= to ? -stride : i < from && i >= to ? stride : 0;
      item.style.translate = `0 ${shift}px`;
    });
  }, options);

  list.addEventListener('pointerup', event => {
    if (!drag || event.pointerId !== drag.pointer) return;
    const { from, to } = drag;
    const box = list.getBoundingClientRect();
    const dropped = list.children[from] === drag.rows[from] && list.children[to] === drag.rows[to] &&
      from !== to && event.clientX >= box.left && event.clientX <= box.right &&
      event.clientY >= box.top && event.clientY <= box.bottom;
    finish(dropped);
    if (dropped) settings.move(from, to);
  }, options);
  list.addEventListener('lostpointercapture', cancel, options);
  list.addEventListener('pointercancel', cancel, options);
  list.addEventListener('keydown', () => { if (!drag) clearLift(); }, options);
  window.addEventListener('keydown', event => { if (event.key === 'Escape') cancel(); }, options);
  window.addEventListener('blur', cancel, options);
  window.addEventListener('resize', cancel, options);
  const unwatch = watchMotion(list, () => { clearLift(); cancel(); });
  return {
    update(next: ReorderSettings) { settings = next; },
    destroy() {
      controller.abort();
      unwatch();
      clearLift();
      cancel();
      if (releaseFrame !== undefined) {
        cancelAnimationFrame(releaseFrame);
        settings.dragging(false);
      }
    }
  };
}
