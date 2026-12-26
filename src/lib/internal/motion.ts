export const motionPreference = '(prefers-reduced-motion: no-preference) and (forced-colors: none)';

let preference: MediaQueryList | undefined;

// Resolve lazily: these modules are also imported during server rendering.
function motionMedia() {
  return preference ??= matchMedia(motionPreference);
}

export function motionEnabled(node: Element) {
  return motionMedia().matches && !node.closest('[data-ob-motion="off"]');
}

// Observe only the opt-out attribute, once per document rather than once per
// control. A wrapper can change while a descendant's animation is running.
const listeners = new Map<Element, Set<() => void>>();
let observer: MutationObserver | undefined;

function notify(changes?: MutationRecord[]) {
  for (const [node, callbacks] of listeners) {
    if (!changes || changes.some(({ target }) => target.contains(node) || node.contains(target))) {
      for (const callback of callbacks) callback();
    }
  }
}

function preferenceChanged() {
  notify();
}

export function watchMotion(node: Element, changed: () => void) {
  if (!observer) {
    observer = new MutationObserver(notify);
    observer.observe(document, { attributeFilter: ['data-ob-motion'], subtree: true });
    motionMedia().addEventListener('change', preferenceChanged);
  }
  const callbacks = listeners.get(node) ?? new Set<() => void>();
  listeners.set(node, callbacks);
  callbacks.add(changed);
  return () => {
    callbacks.delete(changed);
    if (!callbacks.size) listeners.delete(node);
    if (!listeners.size) {
      observer?.disconnect();
      observer = undefined;
      motionMedia().removeEventListener('change', preferenceChanged);
    }
  };
}
