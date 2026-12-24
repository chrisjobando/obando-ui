<script lang="ts">
  import type { Snippet } from 'svelte';
  import { on } from 'svelte/events';

  type Props = {
    open?: boolean;
    list: Snippet<[show: (trigger: HTMLElement) => void]>;
    editor: Snippet<[close: () => void]>;
  };
  let { open = $bindable(false), list, editor }: Props = $props();
  let origin: HTMLElement | undefined;
  let restore: (() => void) | undefined;

  function show(trigger: HTMLElement) {
    origin = trigger;
    open = true;
  }

  function close() {
    open = false;
  }

  function syncFocus(panel: HTMLElement) {
    if (!open) {
      restore?.();
      restore = undefined;
      origin = undefined;
      return;
    }

    // The list stays mounted. Remember the scroll containers that revealing the editor can move.
    const row = origin ?? document.activeElement;
    const scroll: [HTMLElement, ScrollToOptions][] = [];
    for (let el = panel.parentElement; el; el = el.parentElement) {
      if (el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth) {
        scroll.push([el, { left: el.scrollLeft, top: el.scrollTop, behavior: 'instant' }]);
      }
    }
    restore = () => {
      if (row instanceof HTMLElement && row.isConnected) row.focus({ preventScroll: true });
      for (const [el, position] of scroll) el.scrollTo(position);
    };

    const target = panel.querySelector<HTMLElement>('[tabindex="-1"]') ?? panel;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });

    return on(panel, 'keydown', event => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
      if (event.target instanceof Element && event.target.closest('dialog') !== panel.closest('dialog')) return;
      event.preventDefault();
      close();
    });
  }
</script>

<div class="ob-in-place">
  <div class="layer list" inert={open}>
    {@render list(show)}
  </div>
  <div class="layer editor" inert={!open} tabindex="-1" {@attach syncFocus}>
    {@render editor(close)}
  </div>
</div>

<style>
  .ob-in-place, .layer { display: grid; grid-template-columns: minmax(0, 1fr); }
  .ob-in-place { overflow: clip; overflow-clip-margin: 6px; }
  .layer { grid-area: 1 / 1; gap: var(--ob-gap); }
  .layer[inert] { visibility: hidden; opacity: 0; }
  /* Keep the list footprint, but don't reserve space for an old expanded draft. */
  .editor[inert] { contain: size; }
  .editor:focus-visible { outline: 2px solid var(--ob-focus); outline-offset: 4px; }

  @media (prefers-reduced-motion: no-preference) {
    .layer {
      --shift: 18px;
      transition: transform var(--ob-drawer) var(--ob-ease), opacity var(--ob-drawer) var(--ob-ease), visibility 0s;
    }
    .layer:dir(rtl) { --shift: -18px; }
    .layer[inert] { transition-delay: 0s, 0s, var(--ob-drawer); }
    .list[inert] { transform: translateX(calc(-1 * var(--shift))); }
    .editor[inert] { transform: translateX(var(--shift)); }
  }
</style>
