<script module lang="ts">
  export type DescriptionListItem = { label: string; value: string | number };
</script>

<script lang="ts">
  let { label, items, layout = 'paired', embedded = false }: {
    label: string;
    /** Labels must be unique within this list. */
    items: readonly DescriptionListItem[];
    layout?: 'paired' | 'stacked';
    embedded?: boolean;
  } = $props();
</script>

{#if items.length}
  <dl class={['ob-description-list', embedded ? 'embedded' : 'ob-surface']} aria-label={label} data-layout={layout}>
    {#each items as item (item.label)}
      <div>
        <dt>{item.label}</dt>
        <dd>{item.value}</dd>
      </div>
    {/each}
  </dl>
{/if}

<style>
  .ob-description-list {
    box-sizing: border-box;
    inline-size: 100%;
    min-inline-size: 0;
    margin: 0;
    text-align: start;
    overflow-wrap: anywhere;
    font: 400 1rem/1.45 var(--ob-body);
    font-variant-numeric: tabular-nums;
    color: var(--ob-text);
  }
  .ob-description-list.ob-surface { padding: 0 clamp(var(--ob-space-3), 4%, var(--ob-space-5)); }
  div {
    display: grid;
    grid-template-columns: min(40%, 14rem) minmax(0, 1fr);
    align-items: baseline;
    gap: var(--ob-space-1) var(--ob-gap);
    padding-block: var(--ob-space-3);
  }
  [data-layout=stacked] > div { grid-template-columns: minmax(0, 1fr); }
  div + div { border-block-start: 1px solid var(--ob-surface-line); }
  .embedded > div:first-child { padding-block-start: 0; }
  .embedded > div:last-child { padding-block-end: 0; }
  dt, dd { min-inline-size: 0; margin: 0; }
  dt { color: var(--ob-muted); font-size: .875rem; line-height: 1.4; }
  dd { font-weight: 500; }
</style>
