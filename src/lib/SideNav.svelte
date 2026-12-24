<script lang="ts">
  import { tabMotion } from './momentum.js';
  import type { SideNavProps } from './navigation.js';
  import { navigationLinks } from './TopNav.svelte';

  const uid = $props.id();
  let { collapsed = $bindable(false), ...props }: SideNavProps = $props();
  const index = $derived(props.mode === 'commands'
    ? props.items.findIndex(item => item.id === props.current)
    : props.items.findIndex(item => item.href === props.current));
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
  <nav class="ob-vertical" id={uid} aria-label={props.label} style:--ob-current={index} use:tabMotion={index}>
    {#if props.mode === 'commands'}
      {#each props.items as item, i (item.id)}
        <button type="button" aria-current={i === index ? 'page' : undefined}
          aria-label={item.label} title={item.label} disabled={item.disabled}
          onclick={event => props.onCommand(item, event)}>
          {#if item.icon}
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d={item.icon} />
            </svg>
          {:else if collapsed}
            {Array.from(item.label.trim())[0]}
          {/if}
          <span>{item.label}</span>
        </button>
      {/each}
    {:else}
      {@render navigationLinks(props.items, index, props.onNavigate, collapsed)}
    {/if}
  </nav>
</aside>
