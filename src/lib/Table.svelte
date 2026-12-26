<script lang="ts" generics="Item extends { id: string | number }, Key extends keyof Item & string">
  import type { Snippet } from 'svelte';
  import Button from './Button.svelte';

  type Column = {
    key: Key;
    label: string;
    numeric?: boolean;
    cell?: Snippet<[Item]>;
  };
  type Sort = { key: Key; direction: 'ascending' | 'descending' };
  let { label, items, columns, sort, onsort }: {
    label: string;
    items: readonly Item[];
    columns: readonly Column[];
    sort?: Sort;
    onsort?: (next: Sort) => void;
  } = $props();

  let viewportWidth = $state(0);
  let tableWidth = $state(0);
  const scrollable = $derived(tableWidth > viewportWidth);

  function sortBy(key: Key) {
    const descending = sort?.key === key && sort.direction === 'ascending';
    onsort?.({ key, direction: descending ? 'descending' : 'ascending' });
  }
</script>

{#snippet heading(column: Column)}
  {column.label}
  {#if onsort || sort?.key === column.key}
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none"
      stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6">
      <path d="M8 13V3m-4 4 4-4 4 4" />
    </svg>
  {/if}
{/snippet}

{#snippet cell(item: Item, column: Column)}
  {#if column.cell}{@render column.cell(item)}{:else}{item[column.key]}{/if}
{/snippet}

<!-- svelte-ignore a11y_no_noninteractive_tabindex (Only overflowing tables need a keyboard scroll target.) -->
<div class="ob-table" bind:clientWidth={viewportWidth} tabindex={scrollable ? 0 : undefined}
  role={scrollable ? 'region' : undefined} aria-label={scrollable ? `${label} scroll area` : undefined}>
  <table aria-label={label} bind:offsetWidth={tableWidth}>
    <thead class={{ sortable: !!onsort }}>
      <tr>
        {#each columns as column (column.key)}
          <th scope="col" class={{ numeric: column.numeric }}
            aria-sort={sort?.key === column.key ? sort.direction : undefined}>
            {#if onsort}
              <Button variant="secondary" aria-label="Sort by {column.label.toLowerCase()}"
                onclick={() => sortBy(column.key)}>
                {@render heading(column)}
              </Button>
            {:else}
              <span>{@render heading(column)}</span>
            {/if}
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each items as item (item.id)}
        <tr>
          {#each columns as column, index (column.key)}
            {#if index === 0}
              <th scope="row" class={{ numeric: column.numeric }}>{@render cell(item, column)}</th>
            {:else}
              <td class={{ numeric: column.numeric }}>{@render cell(item, column)}</td>
            {/if}
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .ob-table { container-type: inline-size; width: 100%; min-width: 0; overflow-x: auto; }
  .ob-table:focus-visible { outline: 2px solid var(--ob-focus); outline-offset: 2px; }
  table {
    --inset: var(--ob-space-4);
    --hit-inset: var(--ob-space-2);
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    color: var(--ob-text);
    font: 400 1rem/1.45 var(--ob-body);
    overflow-wrap: anywhere;
  }
  th, td { padding: var(--ob-space-3) var(--inset); text-align: start; }
  .numeric { text-align: end; font-variant-numeric: tabular-nums; white-space: nowrap; }
  thead { border-radius: 10px; box-shadow: 0 1px var(--ob-layer-edge); }
  thead th {
    color: var(--ob-muted);
    font: 600 .875rem/1.3 var(--ob-body);
    white-space: nowrap;
    background-color: color-mix(in srgb, var(--ob-text) 5%, var(--ob-surface));
  }
  thead th:first-child { border-start-start-radius: 10px; border-end-start-radius: 10px; }
  thead th:last-child { border-start-end-radius: 10px; border-end-end-radius: 10px; }
  thead.sortable th { padding: var(--hit-inset); }
  thead :global(.ob-button) {
    display: flex;
    justify-content: flex-start;
    width: 100%;
    padding-inline: calc(var(--inset) - var(--hit-inset) - 1px);
    color: inherit;
    font: inherit;
    white-space: nowrap;
  }
  thead .numeric :global(.ob-button) { justify-content: flex-end; }
  thead th > span, thead :global(.ob-button > span) { display: flex; align-items: center; gap: var(--ob-space-1); }
  thead .numeric > span, thead .numeric :global(.ob-button > span) { flex-direction: row-reverse; }
  th[aria-sort] { color: var(--ob-focus); }
  svg { flex: none; opacity: 0; transition: var(--ob-still, opacity var(--ob-press), rotate var(--ob-select) var(--ob-ease)); }
  th[aria-sort] svg, :global(.ob-button:focus-visible) svg { opacity: 1; }
  th[aria-sort=descending] svg { rotate: 180deg; }
  tbody th { font: 600 1rem/1.3 var(--ob-heading); }
  tbody td { font-weight: 500; }
  tbody tr + tr > * { border-block-start: 1px solid var(--ob-surface-line); }
  @media (hover: hover) and (pointer: fine) {
    :global(.ob-button:hover:not([data-ob-touch])) svg { opacity: 1; }
    tbody tr:hover > * { background-color: color-mix(in srgb, var(--ob-accent) 14%, var(--ob-surface)); }
  }
  @container (width < 24rem) {
    table { --inset: var(--ob-space-3); --hit-inset: 6px; }
    thead th { font-size: .8125rem; }
  }
  @container (width < 19rem) {
    tr > :not(:first-child) { --inset: var(--ob-space-2); }
    svg { width: 12px; }
  }
  @media (forced-colors: active) {
    thead th { border-block-end: 1px solid CanvasText; }
    tbody tr + tr > * { border-block-start: 1px solid GrayText; }
  }
</style>
