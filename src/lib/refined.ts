import { caretReveal, magneticPress, trackFieldFocus } from './interactions.js';
import { attraction } from './momentum.js';
import { motionEnabled, motionPreference, watchMotion } from './internal/motion.js';

export { caretReveal, magneticPress, selectionMotion, trackFieldFocus, valueMotion } from './interactions.js';

/** Add pointer feedback and optional honeycomb parallax to a mounted region. */
export function refinedHybrid(host: HTMLElement) {
  const press = magneticPress(host, true);
  const choices = attraction(host);
  const focus = trackFieldFocus(host, true);
  const caret = caretReveal(host);
  const controller = new AbortController();
  let frame = 0;
  let offset = 0;
  let origin = 0;

  const distance = () => host.scrollTop - host.getBoundingClientRect().top;
  function paint() {
    frame = 0;
    offset = (distance() - origin) * .75;
    host.style.setProperty('--ob-grid-offset', `${offset}px`);
  }
  function schedule(event: Event) {
    if (frame || !motionEnabled(host)) return;
    if (event.target instanceof Element && !event.target.contains(host)) return;
    frame = requestAnimationFrame(paint);
  }
  if (host.classList.contains('ob-honeycomb')) {
    const options = { passive: true, signal: controller.signal };
    window.addEventListener('scroll', schedule, { ...options, capture: true });
    window.addEventListener('resize', schedule, options);
    const sync = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (!matchMedia(motionPreference).matches) {
        offset = 0;
        host.style.removeProperty('--ob-grid-offset');
      }
      // Resume from the same tile position, even if the page scrolled while off.
      origin = distance() - offset / .75;
    };
    controller.signal.addEventListener('abort', watchMotion(host, sync));
    sync();
  }
  return {
    destroy() {
      press.destroy();
      choices.destroy();
      focus.destroy();
      caret.destroy();
      controller.abort();
      cancelAnimationFrame(frame);
      host.style.removeProperty('--ob-grid-offset');
    }
  };
}
