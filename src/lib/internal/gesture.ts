type Gestures = {
  begin(): void;
  move(offset: number): void;
  release(speed: number, edges: Edges): void;
  cancel(): void;
  step(direction: number): void;
};

type Edges = { start: boolean; end: boolean };
type Drag = {
  pointer: number | null;
  origin: number;
  cross: number;
  step: number;
  edges: Edges;
  active: boolean;
  samples: { point: number; time: number }[];
};

// Leave controls, nested carousels and independent scroll areas in charge of their input.
function edgesAt(host: HTMLElement, target: EventTarget | null, vertical: boolean, page: boolean): Edges | undefined {
  if (!(target instanceof Element)) return;
  const carousel = target.closest('.ob-gesture');
  if (carousel !== host && (!page || carousel || target.closest('aside,nav,header,footer'))) return;
  const control = target.closest(
    'a, button, input, select, textarea, label, summary, dialog, [contenteditable], [tabindex]:not([tabindex="-1"]), ' +
    '[role=button], [role=link], [role=dialog], [role=menu], [role=tooltip], .ob-actions'
  );
  if (control && control !== host) return;
  if (!vertical) return { start: true, end: true };

  const scroller = page ? document.documentElement :
    host.querySelector<HTMLElement>(':scope > .ob-gesture-strip > .ob-gesture-slide:not([inert])');
  if (!scroller?.contains(target)) return;
  for (let el: Element | null = target; el && el !== scroller; el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return;
  }
  return { start: scroller.scrollTop <= 1, end: scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1 };
}

export function gestureInput(host: HTMLDivElement, vertical: boolean, page: boolean, gestures: Gestures) {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const surface = page ? document.documentElement : host;
  let drag: Drag | undefined;

  function reset() {
    const pointer = drag?.pointer;
    drag = undefined;
    if (pointer != null && host.hasPointerCapture(pointer)) host.releasePointerCapture(pointer);
  }

  function cancel() {
    const active = drag?.active;
    reset();
    if (active) gestures.cancel();
  }

  function capture(state: Drag) {
    if (state.pointer !== null) host.setPointerCapture(state.pointer);
    state.active = true;
    gestures.begin();
  }

  function start(event: Event, pointer: number | null, x: number, y: number) {
    if (event.defaultPrevented || drag) return;
    const edges = edgesAt(host, event.target, vertical, page);
    if (!edges || (!edges.start && !edges.end)) return;
    const step = vertical ? surface.clientHeight : host.clientWidth * (host.matches(':dir(rtl)') ? -1 : 1);
    if (!step) return;
    const origin = vertical ? y : x;
    drag = { pointer, origin, cross: x, step, edges, active: false, samples: [{ point: origin, time: event.timeStamp }] };
    if (!vertical) capture(drag);
  }

  function move(event: Event, x: number, y: number) {
    if (!drag) return;
    const point = vertical ? y : x;
    const delta = drag.origin - point;
    if (!drag.active) {
      if (Math.abs(delta) < 6) return;
      if (Math.abs(delta) <= Math.abs(x - drag.cross) || !(delta > 0 ? drag.edges.end : drag.edges.start)) return reset();
      if (drag.pointer === null && !event.cancelable) return reset();
      capture(drag);
    }
    if (vertical && event.cancelable) event.preventDefault();
    const time = event.timeStamp;
    drag.samples = drag.samples.filter(sample => time - sample.time <= 100);
    drag.samples.push({ point, time });
    const offset = delta / drag.step;
    gestures.move((offset > 0 ? drag.edges.end : drag.edges.start) ? offset : 0);
  }

  function release(event: Event, x: number, y: number) {
    if (!drag?.active) return reset();
    move(event, x, y);
    const first = drag.samples[0];
    const distance = (first.point - (vertical ? y : x)) / drag.step;
    const speed = distance * 1000 / Math.max(16, event.timeStamp - first.time);
    const edges = drag.edges;
    reset();
    gestures.release(speed, edges);
  }

  surface.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || (vertical && event.pointerType === 'touch')) return;
    if (vertical && event.target instanceof Element && event.target.closest('pre,code')) return;
    start(event, event.pointerId, event.clientX, event.clientY);
  }, options);
  surface.addEventListener('pointermove', event => {
    if (event.pointerId === drag?.pointer) move(event, event.clientX, event.clientY);
  }, options);
  surface.addEventListener('pointerup', event => {
    if (event.pointerId === drag?.pointer) release(event, event.clientX, event.clientY);
  }, options);
  function lost(event: PointerEvent) {
    if (event.pointerId === drag?.pointer) cancel();
  }
  surface.addEventListener('pointercancel', lost, options);
  surface.addEventListener('lostpointercapture', lost, options);
  surface.addEventListener('pointerleave', event => {
    // Before capture the release can land outside the carousel.
    if (!drag?.active) lost(event);
  }, options);
  surface.addEventListener('dragstart', event => { if (drag?.active) event.preventDefault(); }, options);
  window.addEventListener('blur', cancel, options);

  if (page) {
    // A drag on the page margin does not focus the carousel.
    surface.addEventListener('keydown', event => {
      if (drag?.active && event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        cancel();
      }
    }, options);
  }

  if (vertical) {
    // Decide on the first movement, not when a scrolling finger reaches the edge.
    // Native panning and pinch zoom must remain available for the full slide.
    surface.addEventListener('touchstart', event => {
      if (event.touches.length !== 1) return cancel();
      const touch = event.touches[0];
      start(event, null, touch.clientX, touch.clientY);
    }, { ...options, passive: true });
    surface.addEventListener('touchmove', event => {
      if (drag?.pointer !== null) return;
      if (event.touches.length !== 1) return cancel();
      const touch = event.touches[0];
      move(event, touch.clientX, touch.clientY);
    }, { ...options, passive: false });
    surface.addEventListener('touchend', event => {
      if (drag?.pointer !== null) return;
      const touch = event.changedTouches[0];
      release(event, touch.clientX, touch.clientY);
    }, { ...options, passive: false });
    surface.addEventListener('touchcancel', cancel, options);

    // A trackpad's momentum tail belongs to the original gesture, even on a new slide.
    let lastWheel = -Infinity;
    let direction = 0;
    let distance = 0;
    let consumed = false;
    surface.addEventListener('wheel', event => {
      if (drag || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const fresh = event.timeStamp - lastWheel > 200;
      lastWheel = event.timeStamp;
      if (fresh) {
        const edges = edgesAt(host, event.target, true, page);
        const outward = event.deltaY > 0 ? edges?.end : edges?.start;
        direction = outward && Math.abs(event.deltaY) > Math.abs(event.deltaX) ? Math.sign(event.deltaY) : 0;
        distance = 0;
        consumed = false;
      }
      if (event.cancelable && consumed) event.preventDefault();
      if (consumed || !direction || direction !== Math.sign(event.deltaY)) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? surface.clientHeight : 1;
      distance += Math.abs(event.deltaY) * unit;
      if (distance < 48) return;
      if (event.cancelable) event.preventDefault();
      consumed = true;
      gestures.step(direction);
    }, { ...options, passive: false });
  }

  return { reset, destroy() { controller.abort(); reset(); } };
}
