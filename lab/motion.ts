import type { Config } from './model';
import { attraction, choiceTargets } from '../src/lib/momentum';

export { caretReveal, magneticPress, selectionMotion, trackFieldFocus, valueMotion } from '../src/lib/refined';
export { reorderMotion } from '../src/lib/reorder';
export { lineMotion, selectionTravel, tabMotion } from '../src/lib/momentum';

export function playgroundAttraction(nav: HTMLElement) {
  return attraction(nav, ':scope > a', '.ob-tabs');
}

export function motionAttraction(host: HTMLElement) {
  const index = host.querySelector<HTMLElement>('.motion-index');
  function revealExample() {
    if (!index || index.scrollWidth <= index.clientWidth) return;
    const active = index.querySelector('[aria-current=true]')?.getBoundingClientRect();
    if (!active) return;
    const bounds = index.getBoundingClientRect();
    if (active.left < bounds.left || active.right > bounds.right) {
      index.scrollLeft += active.left - bounds.left + (active.width - bounds.width) / 2;
    }
  }
  const targets = `[data-treatment=momentum] :is(
    ${choiceTargets}, .motion-button .ob-button, .motion-card, .motion-handle,
    .motion-accordion button, .motion-dropdown > button, .motion-track button
  )`;
  const pull = attraction(host, targets, '.motion-track,.ob-tabs,.ob-radios .ob-cluster', '.motion-carousel,.motion-stepper');
  const click = () => requestAnimationFrame(revealExample);
  revealExample();
  window.addEventListener('resize', revealExample);
  index?.addEventListener('click', click);
  return {
    destroy() {
      pull.destroy();
      window.removeEventListener('resize', revealExample);
      index?.removeEventListener('click', click);
    }
  };
}

type MotionSettings = { mode: Config['motion']; speed: number; pattern: Config['background'] };

export function backgroundMotion(layer: HTMLElement, settings: MotionSettings) {
  const parent = layer.parentElement;
  if (!parent) throw new Error('Background effects need a preview container.');
  const host: HTMLElement = parent;
  const scrollFrame = host.querySelector<HTMLElement>('.lab-viewport');
  if (!scrollFrame) throw new Error('Background effects need a preview scroll frame.');
  const viewport: HTMLElement = scrollFrame;
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const controller = new AbortController();
  const options = { passive: true, signal: controller.signal };
  let illumination: AbortController | undefined;
  let frame = 0;
  let pointer: { x: number; y: number } | undefined;

  function paint() {
    frame = 0;
    const { mode, speed, pattern } = settings;
    const rate = preference.matches ? 1 : mode === 'fixed' ? 0 : mode === 'deep' ? speed / 100 : 1;
    const tileHeight = pattern === 'open' ? 69.282 : pattern === 'dots' ? 12 : 27.7128;
    // Wrap at one complete tile so long scrolls never expose the pattern's edge.
    const offset = (viewport.scrollTop * rate) % tileHeight;
    const bounds = pointer && host.getBoundingClientRect();
    layer.style.setProperty('--lab-scroll-y', `${-offset}px`);
    if (pointer && bounds) {
      // Include the pattern layer's 100px overscan in the mask origin.
      layer.style.setProperty('--lab-pointer-x', `${pointer.x - bounds.left + 100}px`);
      layer.style.setProperty('--lab-pointer-y', `${pointer.y - bounds.top + 100 + offset}px`);
      layer.style.setProperty('--lab-illumination', '1');
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function move(event: PointerEvent) {
    if (event.pointerType === 'touch') return;
    pointer = { x: event.clientX, y: event.clientY };
    schedule();
  }
  function leave() {
    pointer = undefined;
    for (const property of ['--lab-pointer-x', '--lab-pointer-y', '--lab-illumination']) layer.style.removeProperty(property);
  }
  function configure() {
    illumination?.abort();
    leave();
    if (settings.mode === 'illuminate' && !preference.matches && fine.matches) {
      illumination = new AbortController();
      const options = { passive: true, signal: illumination.signal };
      host.addEventListener('pointermove', move, options);
      host.addEventListener('pointerleave', leave, options);
      host.addEventListener('pointercancel', leave, options);
      window.addEventListener('blur', leave, options);
      window.addEventListener('scroll', leave, { ...options, capture: true });
      window.addEventListener('resize', leave, options);
    }
    schedule();
  }

  viewport.addEventListener('scroll', schedule, options);
  preference.addEventListener('change', configure, options);
  fine.addEventListener('change', configure, options);
  configure();
  return {
    update(next: MotionSettings) {
      const changedMode = next.mode !== settings.mode;
      settings = next;
      if (changedMode) configure();
      else schedule();
    },
    destroy() {
      controller.abort();
      illumination?.abort();
      cancelAnimationFrame(frame);
      leave();
      layer.style.removeProperty('--lab-scroll-y');
    }
  };
}
