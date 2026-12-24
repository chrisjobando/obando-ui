import { caretReveal, magneticPress, trackFieldFocus } from './interactions.js';
import { attraction } from './momentum.js';

export { caretReveal, magneticPress, selectionMotion, trackFieldFocus, valueMotion } from './interactions.js';

/** Enhance a mounted .ob-refined region. The optional .ob-honeycomb scrolls at 25%. */
export function refinedHybrid(host: HTMLElement) {
  const press = magneticPress(host, true);
  const choices = attraction(host);
  const focus = trackFieldFocus(host, true);
  const caret = caretReveal(host);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  let frame = 0;

  function paint() {
    frame = 0;
    // A local background already travels with the content. Compensate for
    // three quarters of that travel, including any scrolling ancestors.
    const distance = host.scrollTop - host.getBoundingClientRect().top;
    host.style.setProperty('--ob-grid-offset', `${distance * .75}px`);
  }
  function schedule(event: Event) {
    if (frame || reduced.matches) return;
    if (event.target instanceof Element && !event.target.contains(host)) return;
    frame = requestAnimationFrame(paint);
  }
  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    host.style.removeProperty('--ob-grid-offset');
  }
  if (host.classList.contains('ob-honeycomb')) {
    const options = { passive: true, signal: controller.signal };
    window.addEventListener('scroll', schedule, { ...options, capture: true });
    window.addEventListener('resize', schedule, options);
    reduced.addEventListener('change', () => reduced.matches ? clear() : paint(), options);
    if (!reduced.matches) paint();
  }
  return {
    destroy() {
      press.destroy();
      choices.destroy();
      focus.destroy();
      caret.destroy();
      controller.abort();
      clear();
    }
  };
}
