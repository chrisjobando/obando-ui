<script module lang="ts">
  export type ComboboxOption = {
    value: string;
    label: string;
    detail?: string;
    keywords?: string;
    disabled?: boolean;
  };
</script>

<script lang="ts">
  import IconButton from './IconButton.svelte';
  import TextField from './TextField.svelte';
  import { trackActionMenu } from './action-menu.js';

  type Option = ComboboxOption;
  type Props = {
    id?: string;
    label: string;
    placeholder?: string;
    options: readonly Option[];
    onpick: (option: Option) => void;
    emptyMessage?: string;
    optionsLabel?: string;
    listLabel?: string;
  };
  const uid = $props.id();
  let { id = uid, label, placeholder, options, onpick, emptyMessage = 'No matching options.',
    optionsLabel, listLabel }: Props = $props();
  let host: HTMLDivElement;
  let query = $state('');
  let open = $state(false);
  let activeValue = $state<string>();
  const listId = $derived(`${id}-listbox`);
  const term = $derived(query.trim().toLowerCase());
  const matches = $derived(options.filter(option =>
    option.label.toLowerCase().includes(term) || option.keywords?.toLowerCase().includes(term)));
  const enabled = $derived(matches.filter(option => !option.disabled));
  // A lone filtered choice can be confirmed directly. Otherwise arrows choose the suggestion.
  const activeIndex = $derived(term && enabled.length === 1 ? 0 : enabled.findIndex(option => option.value === activeValue));
  const active = $derived(open ? enabled[activeIndex] : undefined);
  const activeId = $derived(active ? `${listId}-${matches.indexOf(active)}` : undefined);

  function show() {
    open = true;
    activeValue = undefined;
  }

  function dismiss() {
    open = false;
    activeValue = undefined;
    query = '';
  }

  function toggle() {
    if (open) return dismiss();
    host.querySelector('input')?.focus({ preventScroll: true });
    show();
  }

  function outside(event: Event) {
    if (open && !event.composedPath().includes(host)) dismiss();
  }

  function pick(option: Option) {
    if (!open || !enabled.includes(option)) return;
    host.querySelector('input')?.focus({ preventScroll: true });
    dismiss();
    onpick(option);
  }

  function keydown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
      event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Tab') return dismiss();
    if (event.shiftKey) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      open = true;
      const next = event.key === 'ArrowDown'
        ? enabled[activeIndex + 1] ?? enabled[0]
        : enabled[activeIndex - 1] ?? enabled.at(-1);
      activeValue = next?.value;
    } else if (open && event.key === 'Enter') {
      event.preventDefault();
      if (active) pick(active);
    } else if (open && event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    }
  }

  function reveal(panel: HTMLDivElement) {
    if (matches.length && active) {
      panel.querySelector('[aria-selected="true"]')?.scrollIntoView({
        block: 'nearest', inline: 'nearest', behavior: 'instant'
      });
    } else {
      panel.scrollTop = 0;
    }
  }
</script>

<svelte:document onpointerdowncapture={outside} onfocusincapture={outside} />

<div class="combobox ob-actions" {@attach node => { host = node; }}>
  <TextField {id} {label} {placeholder} bind:value={query}
    role="combobox" autocomplete="off" aria-autocomplete="list" aria-haspopup="listbox"
    aria-controls={listId} aria-expanded={open} aria-activedescendant={activeId}
    aria-describedby={open && !matches.length ? `${id}-empty` : undefined}
    onfocus={show} onclick={show} oninput={show} onkeydown={keydown} />
  <IconButton class="picker-toggle ob-inline-icon" tabindex={-1} label={optionsLabel ?? `${label} options`}
    aria-controls={listId} aria-expanded={open} aria-haspopup="listbox"
    onmousedown={event => event.preventDefault()} onclick={toggle}>
    <span class="ob-chevron" aria-hidden="true"></span>
  </IconButton>
  <div class="ob-menu" inert={!open} tabindex="-1"
    {@attach open && (panel => trackActionMenu(host, panel))} {@attach open && reveal}>
    <div id={listId} role="listbox" aria-label={listLabel ?? label}>
      {#each matches as option, index (option.value)}
        {@const detail = option.detail?.trim()}
        <button type="button" role="option" tabindex="-1" id="{listId}-{index}"
          aria-selected={active === option} disabled={option.disabled}
          onmousedown={event => event.preventDefault()} onclick={() => pick(option)}>
          {option.label}
          {#if detail}<small>{detail}</small>{/if}
        </button>
      {/each}
    </div>
    {#if !matches.length}
      <p class="empty" id="{id}-empty" role="status">{emptyMessage}</p>
    {/if}
  </div>
</div>

<style>
  .combobox { position: relative; min-width: 0; width: 100%; height: fit-content; }
  .combobox :global(input) { padding-inline-end: calc(44px + var(--ob-space-2)); }
  .combobox :global(.picker-toggle) {
    position: absolute;
    inset-inline-end: 0;
    bottom: 0;
  }
  .ob-menu { width: 100%; padding: var(--ob-space-1); }
  .ob-menu button, .empty {
    display: block;
    padding: var(--ob-space-2) var(--ob-space-3);
    overflow-wrap: anywhere;
  }
  button[aria-selected="true"] {
    background: color-mix(in srgb, var(--ob-accent) 20%, var(--ob-surface));
    outline: 2px solid var(--ob-focus);
    outline-offset: -2px;
  }
  small {
    display: block;
    margin-top: var(--ob-space-1);
    font-size: .8125rem;
    font-weight: 400;
    color: var(--ob-muted);
  }
  .empty { margin: 0; font-size: .875rem; color: var(--ob-muted); }
</style>
