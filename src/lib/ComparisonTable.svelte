<script lang="ts" generics="Item extends { id: string | number }">
  import { tick, type Snippet } from 'svelte';
  import IconButton from './IconButton.svelte';

  type Field = {
    label: string;
    value: (item: Item) => string | number;
    /** Render a custom cell while comparing the underlying value. */
    cell?: Snippet<[Item]>;
  };
  let {
    label, items, itemLabel, fields, orientation = 'columns', differencesOnly = false,
    itemHeading = 'Item', fieldHeading = 'Detail', onremove
  }: {
    label: string;
    items: readonly Item[];
    itemLabel: (item: Item) => string;
    fields: readonly Field[];
    orientation?: 'columns' | 'rows';
    differencesOnly?: boolean;
    itemHeading?: string;
    fieldHeading?: string;
    onremove?: (item: Item) => void;
  } = $props();

  const rows = $derived(orientation === 'rows');
  const visible = $derived(!differencesOnly || items.length < 2 ? fields : fields.filter(field => {
    const first = field.value(items[0]);
    return items.some(item => field.value(item) !== first);
  }));

  let size = 0;
  let headerHeight = $state(0);
  let labelWidth = $state(0);
  let across = $state(false);
  let down = $state(false);
  let region: HTMLDivElement;

  function updateEdges(box: HTMLDivElement) {
    across = box.matches(':dir(rtl)') ? box.scrollLeft < 0 : box.scrollLeft > 0;
    down = box.scrollTop > 0;
  }

  function followAddition(box: HTMLDivElement) {
    region = box;
    const added = size > 0 && items.length > size;
    if (rows) {
      box.scrollLeft = 0;
      if (added) box.scrollTop = box.scrollHeight;
    } else {
      box.scrollTop = 0;
      if (added) box.scrollLeft = box.matches(':dir(rtl)') ? -box.scrollWidth : box.scrollWidth;
    }
    size = items.length;
    updateEdges(box);
  }

  function revealRemoveButton(button: HTMLButtonElement) {
    if (!button.matches(':focus-visible')) return;
    const column = button.closest('th[scope="col"]');
    const target = column && column.clientWidth <= region.clientWidth - labelWidth ? column : button;
    target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  }

  async function remove(item: Item, trigger: HTMLButtonElement) {
    const index = items.indexOf(item);
    const focused = document.activeElement === trigger;
    onremove?.(item);
    await tick();
    if (!focused || trigger.isConnected || !region.isConnected || document.activeElement !== document.body) return;
    const buttons = region.querySelectorAll<HTMLButtonElement>('[data-remove]');
    (buttons[index] ?? buttons[index - 1] ?? region).focus();
  }
</script>

{#snippet name(item: Item)}
  {@const title = itemLabel(item)}
  <div class="identity">
    <span>{title}</span>
    {#if onremove}
      <IconButton label="Remove {title} from comparison" data-remove
        onfocus={event => revealRemoveButton(event.currentTarget)}
        onclick={event => remove(item, event.currentTarget)}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"
          stroke="currentColor" stroke-linecap="round" stroke-width="1.75">
          <path d="M4 4l8 8m0-8-8 8" />
        </svg>
      </IconButton>
    {/if}
  </div>
{/snippet}

{#snippet cell(item: Item, field: Field)}
  <td>
    {#if field.cell}{@render field.cell(item)}{:else}{field.value(item)}{/if}
  </td>
{/snippet}

<!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users can scroll large comparisons.) -->
<div class="ob-comparison" role="region" aria-label={label} tabindex="0"
  data-across={across} data-down={down}
  style:scroll-padding-block-start="{headerHeight}px" style:scroll-padding-inline-start="{labelWidth}px"
  onscroll={event => updateEdges(event.currentTarget)} {@attach followAddition}>
  <table class={{ rows }} aria-label={label} hidden={!items.length}>
    <thead bind:offsetHeight={headerHeight}>
      <tr>
        <th scope="col" bind:offsetWidth={labelWidth}>{rows ? itemHeading : fieldHeading}</th>
        {#if rows}
          {#each visible as field (field.label)}<th scope="col">{field.label}</th>{/each}
        {:else}
          {#each items as item (item.id)}<th scope="col">{@render name(item)}</th>{/each}
        {/if}
      </tr>
    </thead>
    <tbody>
      {#if rows}
        {#each items as item (item.id)}
          <tr>
            <th scope="row">{@render name(item)}</th>
            {#each visible as field (field.label)}{@render cell(item, field)}{/each}
          </tr>
        {/each}
      {:else}
        {#each visible as field (field.label)}
          <tr>
            <th scope="row">{field.label}</th>
            {#each items as item (item.id)}{@render cell(item, field)}{/each}
          </tr>
        {/each}
      {/if}
    </tbody>
  </table>
  {#if !items.length}
    <p role="status">No items to compare.</p>
  {/if}
</div>
{#if items.length > 1 && fields.length && !visible.length}
  <p role="status">No differences.</p>
{/if}

<style>
  .ob-comparison {
    container-type: inline-size;
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    max-block-size: clamp(16rem, 60dvh, 32rem);
    overflow: auto;
    border: 1px solid var(--ob-surface-line);
    border-radius: 12px;
    background: var(--ob-surface);
  }
  .ob-comparison:focus-visible { outline: 2px solid var(--ob-focus); outline-offset: 3px; }
  p { margin: var(--ob-gap) 0; color: var(--ob-muted); }
  .ob-comparison p { margin-inline: var(--ob-space-4); }
  table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    color: var(--ob-text);
    font: 400 .9375rem/1.45 var(--ob-body);
    font-variant-numeric: tabular-nums;
    text-align: start;
  }
  th, td {
    box-sizing: border-box;
    padding: var(--ob-space-3) var(--ob-space-4);
    text-align: start;
    vertical-align: middle;
    overflow-wrap: anywhere;
  }
  th { font-size: .875rem; font-weight: 600; }
  thead, th:first-child { background: var(--ob-bg); }
  thead th, tbody tr:not(:last-child) > * { border-block-end: 1px solid var(--ob-surface-line); }
  thead {
    position: sticky;
    inset-block-start: 0;
    z-index: 2;
  }
  .ob-comparison[data-down=true] thead { box-shadow: 0 1px var(--ob-layer-edge); }
  th:first-child {
    position: sticky;
    inset-inline-start: 0;
    z-index: 1;
    border-inline-end: 1px solid transparent;
    min-width: 7.5rem;
    width: 7.5rem;
  }
  .ob-comparison[data-across=true] th:first-child {
    border-inline-end-color: var(--ob-surface-line);
    box-shadow: 1px 0 var(--ob-layer-edge);
  }
  .ob-comparison[data-across=true]:dir(rtl) th:first-child { box-shadow: -1px 0 var(--ob-layer-edge); }
  table:not(.rows) th:first-child { white-space: nowrap; }
  .identity {
    display: flex;
    align-items: center;
    gap: var(--ob-space-2);
    min-width: 8rem;
    font: 600 1rem/1.25 var(--ob-heading);
  }
  .identity > span { min-width: 0; }
  /* Keep the 44px hit target, but paint hover and focus on a 24px face. */
  .identity :global(.ob-icon-button) {
    color: var(--ob-muted);
    scroll-margin: var(--ob-space-2);
    border: 0;
    border-radius: var(--ob-space-4);
    padding: 10px;
    background-clip: content-box;
  }
  .identity :global(.ob-icon-button:focus-visible) { outline-offset: -12px; }
  .rows .identity { justify-content: space-between; }
  .rows td { overflow-wrap: normal; }
  .rows th:not(:first-child) { white-space: nowrap; }
  td :global(.ob-meter) { min-width: 5rem; }
  @container (max-width: 540px) {
    th, td { padding-inline: var(--ob-space-3); font-size: .875rem; }
    th:first-child { min-width: 6rem; width: 6rem; }
    .identity { min-width: 7rem; font-size: .875rem; }
    td :global(.ob-meter-heading) { font-size: .75rem; gap: var(--ob-space-1); }
    td :global(.ob-meter) { min-width: 4.5rem; }
  }
</style>
