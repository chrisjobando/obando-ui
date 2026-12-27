<script module lang="ts">
  export type FilterOption = { value: string; label: string };
</script>

<script lang="ts">
  import { tick } from 'svelte';
  import Button from './Button.svelte';
  import Checkbox from './Checkbox.svelte';
  import Dropdown from './Dropdown.svelte';

  type Option = FilterOption;
  let {
    label, options, selected = $bindable([]), mode = 'chips', collapseAfter = 3, fitOneRow = true,
    menuLabel, clearLabel = 'Clear filters'
  }: {
    label: string;
    options: readonly Option[];
    selected?: string[];
    mode?: 'chips' | 'menu';
    /** Maximum visible chips, or null for no count limit. */
    collapseAfter?: number | null;
    fitOneRow?: boolean;
    menuLabel?: string;
    clearLabel?: string;
  } = $props();

  let bar: HTMLDivElement;
  let open = $state(false);
  let capacity = $state(Infinity);
  const menuOnly = $derived(mode === 'menu');
  const fit = $derived(!menuOnly && fitOneRow);
  const candidates = $derived.by(() => {
    if (collapseAfter !== null && (!Number.isSafeInteger(collapseAfter) || collapseAfter < 1)) {
      throw new RangeError('FilterBar collapseAfter must be a positive integer or null.');
    }
    return menuOnly ? [] : options.slice(0, collapseAfter ?? options.length);
  });
  const inlineCount = $derived(fit ? Math.min(candidates.length, capacity) : candidates.length);
  const overflow = $derived(options.slice(inlineCount));
  const applied = $derived(overflow.filter(option => selected.includes(option.value)));

  function measureChips(row: HTMLDivElement) {
    const total = options.length;
    const capped = candidates.length < total;
    const chips = Array.from(row.querySelectorAll<HTMLButtonElement>(':scope > button'));
    const more = row.querySelector<HTMLDivElement>('.more')!;

    function measure() {
      const width = row.getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(row).columnGap);
      const menuWidth = more.getBoundingClientRect().width;
      let used = 0;
      let withMenu = 0;
      for (const chip of chips) {
        used += (used ? gap : 0) + chip.getBoundingClientRect().width;
        if (used + gap + menuWidth <= width) withMenu++;
      }
      // Don't reserve the menu's space if all options fit without it.
      const next = !capped && used <= width ? total : withMenu;
      const focused = document.activeElement;
      const lostChip = chips.slice(next).some(chip => chip === focused);
      const lostMenu = next === total && more.contains(focused);
      capacity = next;
      if (next === total) open = false;
      if (lostChip || lostMenu) {
        void tick().then(() => {
          if (document.activeElement !== focused && document.activeElement !== document.body) return;
          (lostChip ? more.querySelector('button') : chips.at(-1))?.focus();
        });
      }
    }

    const observer = new ResizeObserver(measure);
    for (const node of [row, ...chips, more]) observer.observe(node);
    measure();
    return () => observer.disconnect();
  }

  async function change(next: string[]) {
    const focused = bar.querySelector(':focus');
    selected = next;
    await tick();
    if (focused && !focused.isConnected && document.activeElement === document.body) {
      const trigger = bar.querySelector<HTMLButtonElement>('.more:not([inert]) button');
      (trigger ?? bar.querySelector('button'))?.focus();
    }
  }

  function toggle(value: string) {
    void change(selected.includes(value) ? selected.filter(item => item !== value) : [...selected, value]);
  }
</script>

{#snippet chip(option: Option, removable = false, hidden = false)}
  {@const pressed = removable ? undefined : selected.includes(option.value)}
  <Button class="chip" variant="secondary" aria-pressed={pressed} inert={hidden}
    aria-label={removable ? `Remove ${option.label} filter` : undefined} onclick={() => toggle(option.value)}>
    <span class="chip-content">
      {option.label}
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d={removable ? 'M4 4l8 8m0-8-8 8' : pressed ? 'm2 8 4 4 8-8' : 'M8 3v10M3 8h10'} />
      </svg>
    </span>
  </Button>
{/snippet}

<div class="ob-filter-bar" role="group" aria-label={label} {@attach node => { bar = node; }}>
  <div class="filter-row" {@attach fit && measureChips}>
    {#each candidates as option, i (option.value)}
      {@render chip(option, false, i >= inlineCount)}
    {/each}
    {#if overflow.length || fit}
      <div class="more" inert={!overflow.length}>
        <Dropdown label={menuLabel ?? (menuOnly ? 'Filters' : 'More filters')} variant="secondary" bind:open>
          <div class="options">
            {#each overflow as option (option.value)}
              <Checkbox label={option.label} bind:checked={() => selected.includes(option.value), () => toggle(option.value)} />
            {/each}
          </div>
        </Dropdown>
      </div>
    {/if}
  </div>
  {#if selected.length}
    <div class="applied">
      {#each applied as option (option.value)}
        {@render chip(option, true)}
      {/each}
      <Button variant="secondary" onclick={() => change([])}>{clearLabel}</Button>
    </div>
  {/if}
</div>

<style>
  .ob-filter-bar { display: grid; min-width: 0; grid-template-columns: minmax(0, 1fr); gap: var(--ob-space-2); }
  .filter-row, .applied { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ob-space-2); }
  .filter-row { position: relative; }
  .filter-row > :global(.chip), .more { flex: none; }
  /* Measure the real controls without adding hidden copies or extra tab stops. */
  .filter-row > :global([inert]) {
    position: absolute;
    inset: 0 auto auto 0;
    visibility: hidden;
    width: max-content;
  }
  .options { display: grid; overflow-wrap: anywhere; }
  .ob-filter-bar :global(.ob-button) { max-width: 100%; padding-inline: var(--ob-space-2); }
  .ob-filter-bar :global(.chip) {
    border: 1px solid var(--ob-line);
    border-radius: 24px;
    padding-inline: var(--ob-space-3);
    overflow-wrap: anywhere;
  }
  .ob-filter-bar :global(.chip:is([aria-pressed=true],:not([aria-pressed]))) {
    text-decoration: none;
    border-color: var(--ob-focus);
    background: color-mix(in srgb, var(--ob-accent) 22%, var(--ob-surface));
    color: var(--ob-focus);
  }
  .chip-content { display: flex; align-items: center; gap: 6px; }
  svg { flex: none; }
  @media (max-width: 480px) {
    .ob-filter-bar :global(.chip) { font-size: .8125rem; padding-inline: var(--ob-space-2); }
  }
</style>
