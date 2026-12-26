<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';
  import IconButton from './IconButton.svelte';
  import TextField from './TextField.svelte';

  type Props = Omit<HTMLInputAttributes, 'type' | 'value' | 'children'> & {
    label: string;
    value?: string;
    count?: number;
    total?: number;
    resultLabel?: string;
    clearLabel?: string;
  };
  const countId = $props.id();
  let { label, value = $bindable(''), count, total, resultLabel = 'results', clearLabel = 'Clear search',
    'aria-describedby': describedBy, onkeydown, ...attrs }: Props = $props();
  let input: HTMLInputElement;
  const clearable = $derived(!!value && !attrs.readonly && !attrs.disabled);
  const summary = $derived(count === undefined ? '' : total === undefined ? String(count) : `${count} of ${total}`);

  function clear() {
    if (!clearable) return;
    // Use the same path as typing so both bind:value and oninput receive the change.
    input.value = '';
    input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
    input.focus({ preventScroll: true });
  }

  function keydown(event: KeyboardEvent & { currentTarget: HTMLInputElement }) {
    onkeydown?.call(event.currentTarget, event);
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || event.keyCode === 229 || !clearable) return;
    event.preventDefault();
    clear();
  }
</script>

<div class="search-box" style:--count-space={summary ? `${summary.length + 1}ch` : '0px'}>
  <TextField {...attrs} {label} type="search" bind:value onkeydown={keydown}
    aria-describedby={[describedBy, summary && countId].filter(Boolean).join(' ') || undefined}
    {@attach node => { input = node; }} />
  <svg class="magnifier" width="18" height="18" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
    <circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" />
  </svg>
  {#if clearable}
    <IconButton class="ob-search-clear ob-inline-icon" label={clearLabel}
      onmousedown={event => event.preventDefault()} onclick={clear}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor"
        stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8m0-8-8 8" /></svg>
    </IconButton>
  {/if}
  {#if summary}
    <span id={countId} class="count" role="status">{summary} <span>{resultLabel}</span></span>
  {/if}
</div>

<style>
  .search-box { position: relative; min-width: 0; height: fit-content; --end: 14px; --clear-size: 44px; }
  .search-box:has(:global(.ob-search-clear)) { --end: calc(var(--clear-size) + var(--ob-space-2)); }
  .search-box :global(input) { padding-inline: 38px calc(var(--end) + var(--count-space)); }
  .search-box :global(input::-webkit-search-cancel-button) { appearance: none; }
  .magnifier, .search-box :global(.ob-search-clear), .count { position: absolute; bottom: 0; }
  .magnifier { inset-inline-start: var(--ob-space-3); bottom: 13px; pointer-events: none; color: var(--ob-muted); }
  .search-box :global(.ob-search-clear) { inset-inline-end: 0; }
  .count {
    font: 400 .8125rem/44px var(--ob-body);
    font-variant-numeric: tabular-nums;
    color: var(--ob-muted);
    inset-inline-end: var(--end);
    pointer-events: none;
    white-space: nowrap;
  }
  .count span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
