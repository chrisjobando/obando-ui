import { motionEnabled, watchMotion } from './internal/motion.js';

// Touch :active may arrive only after release. Paint contact without taking
// capture, preventing a scroll or replacing the browser's click.
export function touchPress(button: HTMLButtonElement) {
  let contact: AbortController | undefined;

  function reset() {
    contact?.abort();
    contact = undefined;
    button.removeAttribute('data-ob-touch');
    button.removeEventListener('pointerenter', resumeHover);
    button.removeEventListener('pointermove', resumeHover);
  }
  function resumeHover(event: PointerEvent) {
    if (event.pointerType !== 'touch') reset();
  }
  function down(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || button.matches(':disabled,[aria-disabled=true]')) return;
    if (button.hasAttribute('data-ob-touch')) reset();
    if (event.pointerType !== 'touch') return;

    const { pointerId } = event;
    contact = new AbortController();
    const options = { capture: true, passive: true, signal: contact.signal };
    if (button.dataset.variant === 'primary' && motionEnabled(button)) {
      // Press toward the landing point, not toward the direction of the text.
      const box = button.getBoundingClientRect();
      const axis = (point: number, size: number) => Math.max(-1, Math.min(1, 2 * point / size - 1));
      if (box.width && box.height) {
        button.style.setProperty('--ob-touch-x', String(axis(event.clientX - box.left, box.width)));
        button.style.setProperty('--ob-touch-y', String(axis(event.clientY - box.top, box.height)));
        contact.signal.addEventListener('abort', () => {
          button.style.removeProperty('--ob-touch-x');
          button.style.removeProperty('--ob-touch-y');
        });
      }
    }
    button.dataset.obTouch = 'down';
    function release() {
      contact?.abort();
      contact = undefined;
      // A hybrid device can still match (hover: hover) after a tap.
      button.dataset.obTouch = 'up';
      button.addEventListener('pointerenter', resumeHover);
      button.addEventListener('pointermove', resumeHover);
    }
    function end(next: PointerEvent) {
      if (next.pointerId === pointerId) release();
    }
    button.addEventListener('pointermove', next => {
      if (next.pointerId !== pointerId) return;
      // A finger can leave the button under implicit pointer capture.
      const box = button.getBoundingClientRect();
      if (next.clientX < box.left || next.clientX >= box.right ||
          next.clientY < box.top || next.clientY >= box.bottom) release();
    }, options);
    button.addEventListener('pointerleave', end, options);
    button.addEventListener('lostpointercapture', end, options);
    button.addEventListener('blur', release, options);
    window.addEventListener('pointerup', end, options);
    window.addEventListener('pointercancel', end, options);
    window.addEventListener('blur', release, { signal: contact.signal });
  }

  button.addEventListener('pointerdown', down);
  return () => {
    button.removeEventListener('pointerdown', down);
    reset();
  };
}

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
    if (!target || !motionEnabled(target)) return clear();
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
    if (!next || !host.contains(next) || event.buttons || !motionEnabled(next)) return;
    target = next;
    x = event.clientX;
    y = event.clientY;
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function configure() {
    listeners?.abort();
    clear();
    if (!enabled || !fine.matches || !motionEnabled(host)) return;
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
  const unwatch = watchMotion(host, configure);
  configure();
  return {
    update(next: boolean) { enabled = next; configure(); },
    destroy() {
      fine.removeEventListener('change', configure);
      unwatch();
      listeners?.abort();
      clear();
    }
  };
}

// Let the browser wrap the text, including trailing spaces and empty final lines.
function textareaEnd(field: HTMLTextAreaElement, style: CSSStyleDeclaration, width: number) {
  const mirror = document.createElement('div');
  const marker = document.createElement('span');
  mirror.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;contain:strict;padding:0;border:0';
  Object.assign(mirror.style, {
    width: `${width}px`, font: style.font, lineHeight: style.lineHeight,
    letterSpacing: style.letterSpacing, wordSpacing: style.wordSpacing, tabSize: style.tabSize,
    direction: style.direction, textAlign: style.textAlign, textTransform: style.textTransform,
    whiteSpace: style.whiteSpace, overflowWrap: style.overflowWrap, wordBreak: style.wordBreak
  });
  marker.style.cssText = 'display:inline-block;width:0;height:1lh;vertical-align:top';
  mirror.append(field.value, marker);
  document.body.append(mirror);
  const x = marker.offsetLeft;
  const lineTop = marker.offsetTop - field.scrollTop + parseFloat(style.paddingTop);
  const lineHeight = marker.offsetHeight;
  mirror.remove();
  if (lineTop < 0 || lineTop + lineHeight > field.clientHeight) return;
  return { x: style.direction === 'rtl' ? width - x : x, y: lineTop + lineHeight / 2 };
}

/** Decorative hover cue. The native field always owns focus and selection. */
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
        !(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) || input.scrollLeft ||
        !input.matches('.ob-field > .ob-control:enabled:not(:focus,:read-only,[aria-invalid=true])') ||
        (input instanceof HTMLInputElement && !['text', 'search', 'email', 'url', 'tel'].includes(input.type))) return;

    const style = getComputedStyle(input);
    const start = parseFloat(style.borderInlineStartWidth) + parseFloat(style.paddingInlineStart);
    const endPadding = parseFloat(style.paddingInlineEnd);
    // Keep the fractional wrap width while subtracting the borders and scrollbar.
    const width = input instanceof HTMLTextAreaElement
      ? input.getBoundingClientRect().width - (input.offsetWidth - input.clientWidth)
        - parseFloat(style.paddingInlineStart) - endPadding
      : input.offsetWidth - start - endPadding - parseFloat(style.borderInlineEndWidth);
    let x = 0;
    caret.style.top = '';
    if (input instanceof HTMLTextAreaElement) {
      const end = textareaEnd(input, style, width);
      if (!end) return;
      caret.style.top = `${input.clientTop + end.y}px`;
      x = end.x;
    } else if (input.value) {
      metrics ??= document.createElement('canvas').getContext('2d');
      if (!metrics) return;
      metrics.font = style.font;
      metrics.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
      x = metrics.measureText(input.value).width;
    }
    const clearButton = input.type === 'search' && input.value ? parseFloat(style.fontSize) : 0;
    if (x < 0 || x + 2 + clearButton > width) return;
    caret.style.fontSize = style.fontSize;
    caret.style.direction = style.direction;
    caret.style.insetInlineStart = `${start + x}px`;
    input.after(caret);
  }

  const controller = new AbortController();
  const options = { signal: controller.signal };
  host.addEventListener('pointerover', reveal, options);
  host.addEventListener('pointerout', clear, options);
  host.addEventListener('pointercancel', clear, options);
  host.addEventListener('focusin', clear, options);
  host.addEventListener('scroll', event => {
    if (event.target === caret.previousElementSibling) clear();
  }, { ...options, capture: true });
  window.addEventListener('resize', clear, options);
  fine.addEventListener('change', clear, options);
  return {
    update(next: boolean) { enabled = next; if (!next) clear(); },
    destroy() { controller.abort(); clear(); }
  };
}

// A hidden ancestor can prevent an animation from starting or cancel it mid-swap.
function labelSwap(host: HTMLElement, reset: () => void) {
  let active: Animation | undefined;
  function clear() {
    active = undefined;
    reset();
  }
  function track() {
    const outgoing = host.getAnimations({ subtree: true }).find(animation =>
      animation instanceof CSSAnimation && animation.animationName === 'ob-label-out');
    if (!outgoing) return clear();
    active = outgoing;
    const finish = () => { if (active === outgoing) clear(); };
    outgoing.finished.then(finish, finish);
  }
  return { clear, track };
}

/** Blend short labels without replacing the live value or its parent control. */
export function valueMotion(host: HTMLElement, value: string | number | undefined) {
  const { clear, track } = labelSwap(host, () => {
    delete host.dataset.previous;
    delete host.dataset.direction;
  });
  const unwatch = watchMotion(host, clear);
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
      if (previous === undefined || next === undefined || !motionEnabled(host)) return;
      host.dataset.direction = typeof next === 'number' && typeof previous === 'number' && next < previous
        ? 'down' : 'up';
      host.dataset.previous = String(previous);
      track();
    },
    destroy() {
      unwatch();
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
  const { clear, track } = labelSwap(face, () => {
    face.removeAttribute('data-swap');
    outgoing.data = '';
  });
  const observer = new MutationObserver(records => {
    const oldLabel = records[0].removedNodes[0]?.textContent;
    const effect = select.dataset.selectionEffect ?? 'shift';
    if (!motionEnabled(select) || effect === 'off') return clear();
    // A controlled select can echo the same label before the first frame.
    if (!oldLabel || oldLabel === current.textContent) return;
    if (face.hasAttribute('data-swap')) {
      clear();
      face.getAnimations({ subtree: true });
    }
    outgoing.data = oldLabel;
    face.dataset.swap = effect;
    track();
  });
  observer.observe(current, { childList: true });
  const unwatch = watchMotion(select, clear);
  return () => {
    observer.disconnect();
    unwatch();
    clear();
    face.remove();
  };
}
