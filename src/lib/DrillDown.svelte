<script module lang="ts">
  export type DrillDownLevel = { id: string; label: string };
</script>

<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { touchPress } from './interactions.js';
  import { motionEnabled } from './internal/motion.js';

  type Props = {
    label: string;
    path: readonly DrillDownLevel[];
    onnavigate: (index: number) => void;
    summary?: Snippet;
    children: Snippet;
  };
  const uid = $props.id();
  let { label, path, onnavigate, summary, children }: Props = $props();
  const ids = $derived(path.map(item => item.id));
  const current = $derived(path.at(-1));
  let previous: string[] = [];

  function arrive(view: HTMLElement) {
    // Run once per path, not when a label or the contents of this level change.
    const from = previous;
    previous = untrack(() => ids);
    if (!from.length) return;

    const back = previous.length < from.length && previous.every((id, i) => id === from[i]);
    if (motionEnabled(view)) {
      view.dataset.direction = back ? 'back' : 'forward';
      // Re-enabling motion must not replay a finished or interrupted arrival.
      const clear = () => { delete view.dataset.direction; };
      const animation = view.getAnimations().find(item => item instanceof CSSAnimation);
      if (animation) animation.finished.then(clear, clear);
      else clear();
    }
    if (back) {
      // Even on a multi-level jump the first omitted crumb identifies the returning row.
      const child = from[previous.length];
      const row = Array.from(view.querySelectorAll<HTMLElement>('[data-drill-id]'))
        .find(element => element.dataset.drillId === child);
      row?.focus();
      if (row && document.activeElement === row) return;
    }
    document.getElementById(uid)?.focus();
  }
</script>

<div class="ob-drill-down">
  <div class="header">
    <nav aria-label={label}>
      {#each path.slice(0, -1) as item, index (`${index}:${item.id}`)}
        <button type="button" onclick={() => onnavigate(index)} {@attach touchPress}>{item.label}</button>
        <span aria-hidden="true">›</span>
      {/each}
      {#if current}
        <h3 id={uid} aria-current="page" tabindex="-1">{current.label}</h3>
      {/if}
    </nav>
    {@render summary?.()}
  </div>
  {#key JSON.stringify(ids)}
    <div class="view" {@attach arrive}>
      {@render children()}
    </div>
  {/key}
</div>

<style>
  .ob-drill-down { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--ob-space-5); }
  .header, nav { display: flex; align-items: center; flex-wrap: wrap; }
  .header { justify-content: space-between; gap: var(--ob-gap); }
  nav { gap: 0 9px; min-height: 44px; min-width: 0; overflow-wrap: anywhere; }
  h3 { margin: 0; }
  button {
    background: none;
    border: none;
    padding: 0;
    min-height: 44px;
    min-width: 0;
    color: var(--ob-text);
    font: inherit;
    cursor: pointer;
    text-decoration: underline;
    text-underline-offset: 4px;
    overflow-wrap: anywhere;
  }
  :is(button, h3):focus-visible { outline: 2px solid var(--ob-focus); outline-offset: 4px; }
  nav:dir(rtl) span { transform: scaleX(-1); }
  @media (hover: hover) and (pointer: fine) {
    button:hover:not([data-ob-touch]) { color: var(--ob-focus); }
  }
  @media (max-width: 700px) {
    .header { flex-direction: column; align-items: start; gap: 4px; }
  }
  @media (prefers-reduced-motion: no-preference) {
    .view:global([data-direction]) { --offset: 12px; animation: var(--ob-still, arrive var(--ob-drawer) var(--ob-ease)); }
    .view:global([data-direction="back"]), .view:global([data-direction="forward"]):dir(rtl) { --offset: -12px; }
    .view:global([data-direction="back"]):dir(rtl) { --offset: 12px; }
  }
  @keyframes arrive {
    from { transform: translateX(var(--offset)); opacity: .65; }
  }
</style>
