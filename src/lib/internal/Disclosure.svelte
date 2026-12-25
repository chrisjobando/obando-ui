<script lang="ts">
  import type { Snippet } from 'svelte';
  import { on } from 'svelte/events';
  import Button from '../Button.svelte';
  import { trackActionMenu } from '../action-menu.js';

  let { label, open = $bindable(false), disabled, trigger, chevron, variant, actionMenu = false, children }: {
    label: string;
    open?: boolean;
    disabled: boolean;
    trigger?: Snippet;
    chevron: boolean;
    variant?: 'primary' | 'secondary';
    actionMenu?: boolean;
    children: Snippet<[close: () => void]>;
  } = $props();
  const uid = $props.id();
  const expanded = $derived(open && !disabled);
  let host: HTMLDivElement;
  let internalPointer = false;

  function toggle(event: MouseEvent & { currentTarget: HTMLButtonElement }) {
    if (disabled) return;
    if (!actionMenu && !open) event.currentTarget.focus();
    open = !open;
  }

  function close() {
    open = false;
    host.querySelector('button')?.focus();
  }

  function outside(event: Event) {
    // A native label press can briefly focus a focusable ancestor before its
    // forwarded click focuses the input. Do not dismiss mid-gesture.
    if (event.type === 'focusin' && internalPointer) return;
    if (expanded && !event.composedPath().includes(host)) open = false;
  }

  function pointerDown(event: PointerEvent) {
    internalPointer = event.composedPath().includes(host);
    outside(event);
  }

  function escape(event: KeyboardEvent) {
    if (!expanded || event.defaultPrevented || event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    close();
  }

  function watch(panel: HTMLDivElement) {
    host = panel.parentElement as HTMLDivElement;
    if (!expanded) return;
    const stop = trackActionMenu(host, panel);
    if (actionMenu) panel.querySelector<HTMLButtonElement>('button:enabled')?.focus();

    function onkey(event: KeyboardEvent) {
      if (event.key === 'Escape') return escape(event);
      if (!actionMenu || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
      const items = [...panel.querySelectorAll<HTMLButtonElement>('button:enabled')];
      const index = items.findIndex(item => item === document.activeElement);
      event.preventDefault();
      items[(index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
    }

    const off = on(host, 'keydown', onkey);
    return () => {
      off();
      stop();
    };
  }
</script>

<!-- A bound Dropdown can start open with focus outside the disclosure. -->
<svelte:window onpointerdown={pointerDown} onpointerup={() => internalPointer = false}
  onpointercancel={() => internalPointer = false} onfocusin={outside} onkeydown={actionMenu ? undefined : escape} />
<div class="ob-actions">
  <Button aria-label={trigger ? label : undefined} aria-expanded={expanded} aria-controls={uid}
    {variant} {disabled} onclick={toggle}>
    {#if trigger}{@render trigger()}{:else}{label}{/if}
    {#if chevron}<span class="ob-chevron" aria-hidden="true"></span>{/if}
  </Button>
  <div class={actionMenu ? 'ob-menu' : 'ob-dropdown'} id={uid} role="group" aria-label={label}
    inert={!expanded} {@attach watch}>
    {@render children(close)}
  </div>
</div>
