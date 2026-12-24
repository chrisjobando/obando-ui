<script module lang="ts">
  import Badge from './Badge.svelte';
  import { badgeName } from './badge.js';
  import { isNavigationClick, type NavigationItem, type NavigationProps } from './navigation.js';

  export { navigationLinks };
</script>

<script lang="ts">
  import { lineMotion } from './momentum.js';

  let { label, items, current, onNavigate }: NavigationProps = $props();
  const index = $derived(items.findIndex(item => item.href === current));
</script>

{#snippet navigationLinks(links: readonly NavigationItem[], active: number,
  navigate?: NavigationProps['onNavigate'], collapsed?: boolean, overlayIcons?: boolean)}
  {#each links as item, i (item.href)}
    {@const name = item.badge ? `${item.label} ${badgeName(item.badge)}` : item.label}
    {@const overlay = overlayIcons && item.icon && item.badge?.label === undefined ? item.badge : undefined}
    <a href={item.href} aria-current={i === active ? 'page' : undefined}
      aria-label={name} title={item.badge || collapsed !== undefined ? name : undefined}
      onclick={navigate && (event => { if (isNavigationClick(event)) navigate(item, event); })}>
      {#if item.icon}
        {#snippet icon()}
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d={item.icon} />
          </svg>
        {/snippet}
        {#if overlay}
          <span>{item.label}</span>
          <Badge {...overlay} children={icon} />
        {:else}
          {@render icon()}
        {/if}
      {:else if collapsed}
        {Array.from(item.label.trim())[0]}
      {/if}
      {#if !overlay && item.badge}
        <span class="ob-badged-label">{item.label} <Badge {...item.badge} /></span>
      {:else if !overlay}
        <span>{item.label}</span>
      {/if}
    </a>
  {/each}
{/snippet}

<nav class="ob-links" aria-label={label} style:--ob-current={index}
  use:lineMotion={{ index, enabled: true, slow: false }}>
  {@render navigationLinks(items, index, onNavigate)}
</nav>
