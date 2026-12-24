// Text fields can match :focus-visible even after a click. Only suppress the
// outer ring for the current pointer focus, never for keyboard entry.
export function trackFieldFocus(host: HTMLElement, enabled = true) {
  let marked: HTMLElement | undefined;
  let frame = 0;
  function clear() {
    cancelAnimationFrame(frame);
    marked?.removeAttribute('data-pointer-focus');
    marked = undefined;
  }
  function mark(event: MouseEvent) {
    if (!enabled || event.defaultPrevented || event.button !== 0 || !event.detail) return;
    const field = event.target instanceof HTMLLabelElement ? event.target.control : event.target;
    if (!(field instanceof HTMLElement) || !host.contains(field) || !field.matches('input.ob-control, textarea.ob-control')) return;
    clear();
    marked = field;
    field.dataset.pointerFocus = 'true';
    frame = requestAnimationFrame(() => {
      if (!field.matches(':focus')) clear();
    });
  }
  function blur(event: FocusEvent) {
    if (event.target === marked) clear();
  }
  const controller = new AbortController();
  const options = { signal: controller.signal };
  host.addEventListener('mousedown', mark, options);
  host.addEventListener('click', mark, options);
  host.addEventListener('focusout', blur, options);
  host.addEventListener('pointercancel', clear, options);
  return {
    update(next: boolean) { enabled = next; if (!next) clear(); },
    destroy() { controller.abort(); clear(); }
  };
}

export function magneticPress(host: HTMLElement, enabled = true) {
  const fine = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  let listeners: AbortController | undefined;
  let target: HTMLElement | undefined;
  let frame = 0;
  let x = 0;
  let y = 0;

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    target?.style.removeProperty('--ob-pull-x');
    target?.style.removeProperty('--ob-pull-y');
    target = undefined;
  }
  function paint() {
    frame = 0;
    if (!target) return;
    const rect = target.getBoundingClientRect();
    if (!rect.width || !rect.height) return clear();
    // Read the stationary hit target, not the moving face.
    const dx = Math.max(-0.5, Math.min(0.5, (x - rect.left) / rect.width - 0.5));
    const dy = Math.max(-0.5, Math.min(0.5, (y - rect.top) / rect.height - 0.5));
    target.style.setProperty('--ob-pull-x', `${dx * 4}px`);
    target.style.setProperty('--ob-pull-y', `${dy * 2}px`);
  }
  function move(event: PointerEvent) {
    const next = event.target instanceof Element && event.pointerType !== 'touch'
      ? event.target.closest<HTMLElement>(':is(.ob-button,.ob-row,select.ob-control):enabled:not([aria-expanded="true"],[aria-pressed="true"]),.ob-choice')
      : null;
    if (target && target !== next) clear();
    if (!next || !host.contains(next) || event.buttons) return;
    target = next;
    x = event.clientX;
    y = event.clientY;
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function configure() {
    listeners?.abort();
    clear();
    if (!enabled || !fine.matches) return;
    listeners = new AbortController();
    const options = { passive: true, signal: listeners.signal };
    host.addEventListener('pointermove', move, options);
    host.addEventListener('pointerdown', clear, options);
    host.addEventListener('pointerleave', clear, options);
    host.addEventListener('pointercancel', clear, options);
    window.addEventListener('scroll', clear, { ...options, capture: true });
    window.addEventListener('blur', clear, options);
    window.addEventListener('resize', clear, options);
  }
  fine.addEventListener('change', configure);
  configure();
  return {
    update(next: boolean) { enabled = next; configure(); },
    destroy() {
      fine.removeEventListener('change', configure);
      listeners?.abort();
      clear();
    }
  };
}

/** Decorative hover cue. The native input always owns focus and selection. */
export function caretReveal(host: HTMLElement, enabled = true) {
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const caret = document.createElement('span');
  caret.className = 'ob-caret';
  caret.setAttribute('aria-hidden', 'true');
  let metrics: CanvasRenderingContext2D | null = null;

  function clear() { caret.remove(); }
  function reveal(event: PointerEvent) {
    const input = event.target;
    if (!enabled || !fine.matches || event.pointerType === 'touch' ||
        !(input instanceof HTMLInputElement) || !input.value || input.scrollLeft ||
        !input.matches('.ob-field > input.ob-control:enabled:not(:focus,:read-only,[aria-invalid=true])') ||
        !['text', 'search', 'email', 'url', 'tel'].includes(input.type)) return;

    // Measure once on entry, without putting a copy of the field value in the DOM.
    metrics ??= document.createElement('canvas').getContext('2d');
    if (!metrics) return;
    const style = getComputedStyle(input);
    metrics.font = style.font;
    const start = parseFloat(style.borderInlineStartWidth) + parseFloat(style.paddingInlineStart);
    const end = parseFloat(style.borderInlineEndWidth) + parseFloat(style.paddingInlineEnd);
    const x = start + metrics.measureText(input.value).width;
    const clearButton = input.type === 'search' ? parseFloat(style.fontSize) : 0;
    if (x + 2 + clearButton > input.offsetWidth - end) return;
    caret.style.fontSize = style.fontSize;
    caret.style.insetInlineStart = `${x}px`;
    input.after(caret);
  }

  const controller = new AbortController();
  const options = { signal: controller.signal };
  host.addEventListener('pointerover', reveal, options);
  host.addEventListener('pointerout', clear, options);
  host.addEventListener('pointercancel', clear, options);
  host.addEventListener('focusin', clear, options);
  fine.addEventListener('change', clear, options);
  return {
    update(next: boolean) { enabled = next; if (!next) clear(); },
    destroy() { controller.abort(); clear(); }
  };
}

/** Blend short labels without replacing the live value or its parent control. */
export function valueMotion(host: HTMLElement, value: string | number | undefined) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  function clear() {
    delete host.dataset.previous;
    delete host.dataset.direction;
  }
  function finish(event: AnimationEvent) {
    if (event.target === host && event.animationName === 'ob-label-out') clear();
  }
  host.addEventListener('animationend', finish);
  reduced.addEventListener('change', clear);
  return {
    update(next: typeof value) {
      const previous = value;
      value = next;
      if (previous === next) return;
      if (host.hasAttribute('data-previous')) {
        clear();
        // Flush the old pair before restarting a rapid sequence of changes.
        host.getAnimations({ subtree: true });
      }
      if (previous === undefined || next === undefined || reduced.matches) return;
      host.dataset.direction = typeof next === 'number' && typeof previous === 'number' && next < previous
        ? 'down' : 'up';
      host.dataset.previous = String(previous);
    },
    destroy() {
      host.removeEventListener('animationend', finish);
      reduced.removeEventListener('change', clear);
      clear();
    }
  };
}

/** Attach to a single native select. Unsupported pickers keep their normal rendering. */
export function selectionMotion(select: HTMLSelectElement) {
  if (!('HTMLSelectedContentElement' in window) || !CSS.supports('appearance', 'base-select') ||
      select.multiple || select.size > 1 || select.querySelector('button')) return;

  const face = document.createElement('button');
  face.type = 'button';
  face.className = 'ob-select-face';
  const current = document.createElement('selectedcontent');
  const previous = document.createElement('span');
  previous.setAttribute('aria-hidden', 'true');
  // Replacing nodes here would resync the bound select before its change event.
  const outgoing = document.createTextNode('');
  previous.append(outgoing);
  face.append(current, previous);
  select.prepend(face);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  function clear() {
    face.removeAttribute('data-swap');
    outgoing.data = '';
  }
  function finish(event: AnimationEvent) {
    if (event.target === previous) clear();
  }
  const observer = new MutationObserver(records => {
    const oldLabel = records[0].removedNodes[0]?.textContent;
    const effect = select.dataset.selectionEffect ?? 'shift';
    clear();
    if (!oldLabel || oldLabel === current.textContent || reduced.matches || effect === 'off') return;
    // Flush the previous animation before restarting, including rapid keyboard changes.
    for (const animation of face.getAnimations({ subtree: true })) animation.cancel();
    outgoing.data = oldLabel;
    face.dataset.swap = effect;
  });
  observer.observe(current, { childList: true });
  previous.addEventListener('animationend', finish);
  reduced.addEventListener('change', clear);
  return () => {
    observer.disconnect();
    previous.removeEventListener('animationend', finish);
    reduced.removeEventListener('change', clear);
    face.remove();
  };
}
