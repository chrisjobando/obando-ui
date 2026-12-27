<script lang="ts">
  import { touchPress } from './interactions.js';
  import { tabMotion } from './momentum.js';
  import type { NavigationItem, NavigationProps } from './navigation.js';
  import { navigationLinks } from './TopNav.svelte';

  const uid = $props.id();
  let { label, items, current, onnavigate, onNavigate, open = $bindable(false) }:
    NavigationProps & { open?: boolean } = $props();
  const index = $derived(items.findIndex(item => item.href === current));

  function focusDrawer(layer: HTMLDivElement) {
    document.getElementById(`${uid}-close`)?.focus({ preventScroll: true });
    return () => {
      // Leave focus alone if it has moved outside the non-modal drawer.
      if (document.activeElement === document.body || layer.contains(document.activeElement)) {
        document.getElementById(`${uid}-menu`)?.focus({ preventScroll: true });
      }
    };
  }

  function dismiss() {
    open = false;
  }

  function navigate(item: NavigationItem, event: MouseEvent) {
    dismiss();
    (onnavigate ?? onNavigate)?.(item, event);
  }

  function escape(event: KeyboardEvent) {
    if (!open || event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    event.stopPropagation();
    dismiss();
  }
</script>

<button type="button" class="ob-nav-trigger" aria-label="Menu" aria-haspopup="dialog"
  id="{uid}-menu" aria-controls={uid} aria-expanded={open} onclick={() => open = !open} onkeydown={escape}>
  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
    <path d="M3 6h18M3 12h18M3 18h18" />
  </svg>
  <span>Menu</span>
</button>
<div class="ob-drawer-layer" data-open={open} inert={!open} aria-hidden={!open} {@attach open && focusDrawer}>
  <button type="button" class="ob-drawer-shade" tabindex="-1" aria-label="Dismiss navigation"
    onclick={dismiss}></button>
  <div class="ob-drawer-panel ob-surface" id={uid} role="dialog" aria-label={label}
    tabindex="-1" onkeydown={escape}>
    <div class="ob-dialog-heading">
      <h3>{label}</h3>
      <button type="button" class="ob-button" data-variant="secondary" id="{uid}-close"
        onclick={dismiss} {@attach touchPress}>Close</button>
    </div>
    <nav class="ob-vertical" aria-label={label} data-ob-motion={open ? undefined : 'off'}
      style:--ob-current={index} use:tabMotion={index}>
      {@render navigationLinks(items, index, navigate)}
    </nav>
  </div>
</div>
<noscript>
  {#if !open}
    <nav class="ob-vertical" aria-label={label} style:--ob-current={index}>
      {@render navigationLinks(items, index)}
    </nav>
  {/if}
</noscript>
