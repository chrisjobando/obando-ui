<script lang="ts">
  import Badge from './Badge.svelte';
  import { badgeName, type BadgeValue } from './badge.js';
  import { tabMotion } from './momentum.js';
  import { isNavigationClick, type SideNavProps } from './navigation.js';

  type Item = SideNavProps['items'][number];
  const uid = $props.id();
  let { collapsed = $bindable(false), collapsible = true, ...props }: SideNavProps = $props();
  const isCollapsed = $derived(collapsible && collapsed);
  const index = $derived(props.mode === 'commands'
    ? props.items.findIndex(item => item.id === props.current)
    : props.items.findIndex(item => item.href === props.current));

  function itemDetails({ label, count, badge: explicitBadge }: Item) {
    const badge = explicitBadge ?? (count === undefined ? undefined : { count });
    return { badge, name: badge ? `${label} ${badgeName(badge)}` : label };
  }
</script>

{#snippet itemContent(item: Item, badge?: BadgeValue)}
  {#if item.icon}
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d={item.icon} />
    </svg>
  {:else if isCollapsed}
    {Array.from(item.label.trim())[0]}
  {/if}
  <span class="ob-nav-label">{item.label}</span>
  {#if badge}
    <Badge {...badge} />
  {/if}
{/snippet}

<aside class="ob-side" data-collapsed={isCollapsed}>
  {#if collapsible}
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
  {/if}
  <nav class="ob-vertical" id={uid} aria-label={props.label} style:--ob-current={index} use:tabMotion={index}>
    {#if props.mode === 'commands'}
      {#each props.items as item, i (item.id)}
        {@const { name, badge } = itemDetails(item)}
        <button type="button" aria-current={i === index ? 'page' : undefined}
          aria-label={name} title={name} disabled={item.disabled}
          onclick={event => (props.oncommand ?? props.onCommand)?.(item, event)}>
          {@render itemContent(item, badge)}
        </button>
      {/each}
    {:else}
      {@const navigate = props.onnavigate ?? props.onNavigate}
      {#each props.items as item, i (item.href)}
        {@const { name, badge } = itemDetails(item)}
        <a href={item.href} aria-current={i === index ? 'page' : undefined}
          aria-label={name} title={name}
          onclick={navigate && (event => { if (isNavigationClick(event)) navigate(item, event); })}>
          {@render itemContent(item, badge)}
        </a>
      {/each}
    {/if}
  </nav>
</aside>
