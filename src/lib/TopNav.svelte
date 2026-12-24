<script module lang="ts">
  import { isNavigationClick, type NavigationItem, type NavigationProps } from './navigation.js';

  export { navigationLinks };
</script>

<script lang="ts">
  import { lineMotion } from './momentum.js';

  let { label, items, current, onNavigate }: NavigationProps = $props();
  const index = $derived(items.findIndex(item => item.href === current));
</script>

{#snippet navigationLinks(links: readonly NavigationItem[], active: number,
  navigate?: NavigationProps['onNavigate'], collapsed?: boolean)}
  {#each links as item, i (item.href)}
    <a href={item.href} aria-current={i === active ? 'page' : undefined}
      aria-label={item.label} title={collapsed === undefined ? undefined : item.label}
      onclick={navigate && (event => { if (isNavigationClick(event)) navigate(item, event); })}>
      {#if item.icon}
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d={item.icon} />
        </svg>
      {:else if collapsed}
        {Array.from(item.label.trim())[0]}
      {/if}
      <span>{item.label}</span>
    </a>
  {/each}
{/snippet}

<nav class="ob-links" aria-label={label} style:--ob-current={index}
  use:lineMotion={{ index, enabled: true, slow: false }}>
  {@render navigationLinks(items, index, onNavigate)}
</nav>
