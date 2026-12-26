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
  let drag: {
    pointer: number; origin: number; from: number; to: number;
    rows: HTMLElement[]; boxes: DOMRect[];
  } | undefined;

  function finish(dropped: boolean) {
    if (!drag) return;
    const { rows, pointer } = drag;
    drag = undefined;
    if (list.hasPointerCapture(pointer)) list.releasePointerCapture(pointer);
    list.removeAttribute('data-dragging');
    for (const row of rows) {
      row.style.removeProperty('translate');
      row.removeAttribute('data-held');
    }
    if (dropped && settings.enabled) {
      // Suppress FLIP through the DOM update for a previewed drop, never for Escape.
      releaseFrame = requestAnimationFrame(() => {
        releaseFrame = undefined;
        settings.dragging(false);
      });
    } else {
      settings.dragging(false);
    }
  }

  function cancel() {
    finish(false);
  }

  list.addEventListener('pointerdown', event => {
    if (drag || !event.isPrimary || event.button !== 0 || !(event.target instanceof Element)) return;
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
  window.addEventListener('keydown', event => { if (event.key === 'Escape') cancel(); }, options);
  window.addEventListener('blur', cancel, options);
  window.addEventListener('resize', cancel, options);
  const unwatch = watchMotion(list, cancel);
  return {
    update(next: ReorderSettings) { settings = next; },
    destroy() {
      controller.abort();
      unwatch();
      cancel();
      if (releaseFrame !== undefined) {
        cancelAnimationFrame(releaseFrame);
        settings.dragging(false);
      }
    }
  };
}
