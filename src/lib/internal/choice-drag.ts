import { motionEnabled, watchMotion } from './motion.js';

type Choice = HTMLInputElement | HTMLButtonElement;
const segments = ':scope > label > input[type=radio], :scope > button';
const disabled = ':disabled, [aria-disabled=true]';
const inactive = '[inert], [aria-disabled=true]';
// Matches the carousel: shorter horizontal travel back to the start is a tap.
const tapSlop = 10;

/** Attach to a switch input or the grid containing the native segment controls. */
export function choiceDrag(track: HTMLElement) {
  const toggle = track instanceof HTMLInputElement ? track : null;
  const hit = toggle?.closest('label') ?? track;
  const listeners = new AbortController();
  const { signal } = listeners;
  let cancelContact: (() => void) | undefined;
  let consumed: number | undefined;
  let candidate: HTMLElement | undefined;
  let frame = 0;

  function clear() {
    cancelAnimationFrame(frame);
    candidate?.removeAttribute('data-ob-drop');
    candidate = undefined;
    track.style.removeProperty('--ob-drag-at');
    track.style.removeProperty('--ob-drag-swell');
    track.style.removeProperty('--ob-drag-lead');
    delete track.dataset.obDragging;
  }

  // Suppress only the compatibility click after a drag/cancellation. Keyboard,
  // assistive and native .click() activations have no pointer click count.
  hit.addEventListener('click', event => {
    if (consumed === undefined || !event.detail) return;
    if (event instanceof PointerEvent && event.pointerId > 0 && event.pointerId !== consumed) return;
    consumed = undefined;
    event.preventDefault();
    event.stopPropagation();
  }, { capture: true, signal });

  const reset = () => (cancelContact ?? clear)();
  hit.addEventListener('keydown', reset, { signal });
  hit.addEventListener('pointerdown', down => {
    if (!down.isPrimary || down.button !== 0 || down.buttons !== 1) return;
    consumed = undefined;
    clear();
    if (down.defaultPrevented || !(down.target instanceof Element) || !track.contains(down.target)
      || down.target.closest(inactive)) return;
    const { target, pointerId, clientX, clientY } = down;

    // Options are keyed and can change without remounting the track. Include
    // disabled stops in the geometry, but never start or drop on one.
    const controls = toggle ? [toggle] : Array.from(track.querySelectorAll<Choice>(segments));
    if (!toggle && controls.length < 2) return;
    const faces = controls.map(control => !toggle && control instanceof HTMLInputElement ? control.parentElement! : control);
    const last = toggle ? 1 : controls.length - 1;
    const clamp = (value: number) => Math.max(0, Math.min(last, value));
    const { left, width, height } = faces[0].getBoundingClientRect();
    const step = toggle
      ? (toggle.matches(':dir(rtl)') ? -1 : 1) * (width > height ? width - height : width)
      : faces[1].getBoundingClientRect().left - left;
    if (!step || !width) return;
    const origin = left + (toggle ? width - step : width) / 2;
    const position = (x: number) => clamp((x - origin) / step);
    let previous = position(clientX);
    const from = toggle ? 0 : Math.round(previous);
    const source = controls[from];
    const owner = target.closest('input,button,label,a,select,textarea,summary,[contenteditable],[tabindex],[role=button],[role=link]');
    if (source.matches(disabled) || (target !== track && owner !== source && owner !== faces[from])) return;

    const selected = () => toggle ? Number(toggle.checked) : controls.findIndex(control =>
      control instanceof HTMLInputElement ? control.checked : control.getAttribute('aria-pressed') === 'true');
    const initial = selected();
    const contact = new AbortController();
    const options = { signal: contact.signal, capture: true, passive: true };
    let dragging = false;
    let direction = 0;
    let time = down.timeStamp;
    let speed = 0;
    let reach = 0;

    function end(blockClick: boolean) {
      contact.abort();
      cancelContact = undefined;
      if (blockClick) consumed = pointerId;
      if (dragging && track.hasPointerCapture(pointerId)) track.releasePointerCapture(pointerId);
    }

    function cancel() {
      end(true);
      clear();
    }

    // The browser decides whether a scroll or a wobbling tap still clicks.
    function handBack() {
      end(false);
      clear();
    }

    function paint(at: number) {
      const motion = motionEnabled(track) && track.dataset.empty !== 'true';
      // Keep position in logical stops. CSS applies the thumb's local travel
      // so a scaled preview doesn't scale the pointer distance twice.
      const delta = at - previous;
      direction += (Math.sign(delta) - direction) * (1 - Math.exp(-12 * Math.abs(delta)));
      previous = at;
      const swell = motion ? Math.sin(Math.PI * (at % 1)) ** 2 : 0;
      const lead = toggle ? direction * Math.sign(step) : direction;
      track.style.setProperty('--ob-drag-at', String(at));
      track.style.setProperty('--ob-drag-swell', String(swell));
      track.style.setProperty('--ob-drag-lead', String(swell * lead));

      const index = Math.round(at);
      const drop = !toggle && !motion && !controls[index].matches(disabled) ? faces[index] : undefined;
      if (candidate !== drop) {
        candidate?.removeAttribute('data-ob-drop');
        candidate = drop;
        candidate?.setAttribute('data-ob-drop', '');
      }
    }

    function release(at: number) {
      const stop = Math.round(at);
      // A short wobble that ends where it started is still a tap.
      if (stop === initial && reach < tapSlop) return handBack();
      end(true);
      const choice = toggle ?? controls[stop];
      if (!toggle) {
        const current = track.querySelectorAll<Choice>(segments);
        if (controls.length !== current.length || controls.some((item, i) => item !== current[i])) return clear();
      }
      if (choice.matches(disabled) || selected() !== initial) return clear();

      // Only the control's own activation changes checked state, bindings or
      // preview mode. Leave focus alone if a consumer moved it during activation.
      const focus = document.activeElement;
      const empty = track.dataset.empty === 'true';
      if (stop !== initial) choice.click();
      if (signal.aborted || !track.isConnected) return clear();
      if (document.activeElement === focus && track.contains(focus) && track.contains(choice)) {
        choice.focus({ preventScroll: true });
      }

      // Keep the drag marker through the binding flush, even at an exact stop,
      // so switchMotion doesn't replay a click's full trip after a drag.
      const start = performance.now();
      const offset = at - stop;
      const slope = Math.max(-.012, Math.min(.012, speed)) + .045 * offset;
      function settle(now: number) {
        if (empty || !offset || !motionEnabled(track) || !track.contains(choice) || selected() !== stop) return clear();
        const t = Math.max(0, now - start);
        if (t >= 160) {
          paint(stop);
          frame = requestAnimationFrame(clear);
          return;
        }
        paint(clamp(stop + (offset + slope * t) * Math.exp(-.045 * t)));
        frame = requestAnimationFrame(settle);
      }
      frame = requestAnimationFrame(settle);
    }

    function move(event: PointerEvent) {
      if (event.pointerId !== pointerId) return;
      if (down.defaultPrevented) return end(false);
      const up = event.type === 'pointerup';
      if (!event.isPrimary || event.buttons !== (up ? 0 : 1) || (up && event.button !== 0)
        || !track.isConnected || !track.contains(target) || source.matches(disabled) || track.closest(inactive)) return cancel();
      if (!dragging) {
        const dx = Math.abs(event.clientX - clientX);
        const dy = Math.abs(event.clientY - clientY);
        if (Math.max(dx, dy) < 5) {
          if (up) end(false);
          return;
        }
        if (dy >= dx) return handBack();
        // Only a live horizontal move needs capture. Leave taps, vertical pans
        // and pinch recognition with the browser.
        if (!up && event.isTrusted) track.setPointerCapture(pointerId);
        dragging = true;
        for (const animation of toggle?.getAnimations({ subtree: true }) ?? []) {
          if (animation.effect instanceof KeyframeEffect && animation.effect.pseudoElement === '::before') {
            animation.cancel();
          }
        }
        track.dataset.obDragging = '';
        contact.signal.addEventListener('abort', watchMotion(track, () => paint(previous)));
      }
      const at = position(event.clientX);
      reach = Math.max(reach, Math.abs(event.clientX - clientX));
      const elapsed = event.timeStamp - time;
      if (at !== previous) {
        speed = (at - previous) / Math.max(8, elapsed);
        time = event.timeStamp;
      }
      if (elapsed > 70) speed = 0;
      paint(at);
      if (up) release(at);
    }

    cancelContact = cancel;
    window.addEventListener('pointermove', move, options);
    window.addEventListener('pointerup', move, options);
    window.addEventListener('pointercancel', event => { if (event.pointerId === pointerId) cancel(); }, options);
    window.addEventListener('lostpointercapture', event => {
      // Implicit touch capture on a child passes to the grid at drag start.
      if (event.pointerId === pointerId && (event.target === track || !track.hasPointerCapture(pointerId))) cancel();
    }, options);
    window.addEventListener('pointerdown', cancel, options);
    window.addEventListener('keydown', event => { if (event.key === 'Escape') cancel(); }, options);
    window.addEventListener('blur', cancel, { signal: contact.signal });
    source.addEventListener('blur', cancel, { signal: contact.signal });
  }, { signal });

  return () => {
    listeners.abort();
    reset();
  };
}
