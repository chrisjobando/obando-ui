<script lang="ts">
  import { tabMotion } from './momentum.js';
  import type { NavigationProps } from './navigation.js';
  import { navigationLinks } from './TopNav.svelte';

  const uid = $props.id();
  let { label, items, current, onNavigate, collapsed = $bindable(false) }:
    NavigationProps & { collapsed?: boolean } = $props();
  const index = $derived(items.findIndex(item => item.href === current));
</script>

<aside class="ob-side" data-collapsed={collapsed}>
  <button type="button" class="ob-collapse" aria-expanded={!collapsed} aria-controls={uid}
    aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onclick={() => collapsed = !collapsed}>
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
      <path d={collapsed ? 'M14 9l3 3-3 3' : 'M17 9l-3 3 3 3'} />
    </svg>
    <span>{collapsed ? 'Expand' : 'Collapse'}</span>
  </button>
  <nav class="ob-vertical" id={uid} aria-label={label} style:--ob-current={index} use:tabMotion={index}>
    {@render navigationLinks(items, index, onNavigate, collapsed)}
  </nav>
</aside>
