<script module lang="ts">
  export type ListItem = { id: string | number; label: string; detail?: string; meta?: string };
</script>

<script lang="ts">
  import { lift } from './lift.js';

  type Item = ListItem;

  let { label, items, embedded = false, liftChanges = false }: {
    label: string;
    items: readonly Item[];
    embedded?: boolean;
    liftChanges?: boolean;
  } = $props();
</script>

{#snippet content(item: Item)}
  <div>
    <strong>{item.label}</strong>
    {#if item.detail}<small>{item.detail}</small>{/if}
  </div>
  {#if item.meta}<span class="meta">{item.meta}</span>{/if}
{/snippet}

{#if items.length}
  <ul class={['ob-list', embedded ? 'embedded' : 'ob-surface']} role="list" aria-label={label}>
    {#if liftChanges}
      {#each items as item (item.id)}
        <li transition:lift>{@render content(item)}</li>
      {/each}
    {:else}
      {#each items as item (item.id)}
        <li>{@render content(item)}</li>
      {/each}
    {/if}
  </ul>
{/if}

<style>
  .ob-list {
    container-type: inline-size;
    box-sizing: border-box;
    inline-size: 100%;
    min-inline-size: 0;
    margin: 0;
    padding: 0;
    list-style: none;
    text-align: start;
    overflow-wrap: anywhere;
    font: 400 1rem/1.4 var(--ob-body);
    color: var(--ob-text);
  }
  .ob-list.ob-surface { padding: 0 clamp(var(--ob-space-3), 4%, var(--ob-space-5)); }
  li, div { display: flex; flex-direction: column; gap: var(--ob-space-1); min-inline-size: 0; }
  li { padding-block: var(--ob-space-3); }
  li + li { border-block-start: 1px solid var(--ob-surface-line); }
  .embedded li:first-child { padding-block-start: 0; }
  .embedded li:last-child { padding-block-end: 0; }
  strong { font: 600 1rem/1.3 var(--ob-heading); }
  small, .meta { color: var(--ob-muted); font-size: .875rem; }
  .meta { font-weight: 500; text-wrap: pretty; }
  @container (width >= 21rem) {
    li { flex-direction: row; align-items: center; gap: var(--ob-space-4); padding-block: var(--ob-space-4); }
    .meta { flex: none; max-inline-size: 40%; margin-inline-start: auto; text-align: end; }
  }
</style>
