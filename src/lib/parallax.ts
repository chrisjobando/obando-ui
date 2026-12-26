import { motionEnabled, watchMotion } from './internal/motion.js';

/** Attach to the non-interactive .ob-dots layer inside a positioned container. */
export function parallax(layer: HTMLElement) {
  const host = layer.parentElement;
  if (!host) throw new Error('The dot layer needs a parent element.');

  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  let frame = 0;
  let pointer: { x: number; y: number } | undefined;

  const paint = () => {
    frame = 0;
    const bounds = host.getBoundingClientRect();
    if (bounds.bottom < 0 || bounds.top > window.innerHeight) return;
    const x = pointer ? (pointer.x - bounds.left) / Math.max(1, bounds.width) - 0.5 : 0;
    const y = pointer ? (pointer.y - bounds.top) / Math.max(1, bounds.height) - 0.5 : 0;
    const progress = 0.5 - (bounds.top + bounds.height / 2) / (window.innerHeight + bounds.height);
    layer.style.setProperty('--ob-pan-x', `${-12 * Math.max(-0.5, Math.min(0.5, x))}px`);
    layer.style.setProperty('--ob-pan-y', `${progress * 32 - 10 * Math.max(-0.5, Math.min(0.5, y))}px`);
  };
  function schedule() {
    if (!frame && motionEnabled(layer)) frame = requestAnimationFrame(paint);
  }
  function move(event: PointerEvent) {
    if (!motionEnabled(layer) || !fine.matches || event.pointerType === 'touch') return;
    pointer = { x: event.clientX, y: event.clientY };
    schedule();
  }
  function leave() {
    pointer = undefined;
    schedule();
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    pointer = undefined;
    layer.style.removeProperty('--ob-pan-x');
    layer.style.removeProperty('--ob-pan-y');
  }
  function preference() {
    if (!motionEnabled(layer)) stop();
    else schedule();
  }

  const controller = new AbortController();
  const options = { passive: true, signal: controller.signal };
  host.addEventListener('pointermove', move, options);
  host.addEventListener('pointerleave', leave, options);
  host.addEventListener('pointercancel', leave, options);
  window.addEventListener('scroll', schedule, { ...options, capture: true });
  window.addEventListener('resize', schedule, options);
  const unwatch = watchMotion(layer, preference);
  fine.addEventListener('change', leave, options);
  schedule();
  return {
    destroy() {
      controller.abort();
      unwatch();
      stop();
    }
  };
}
