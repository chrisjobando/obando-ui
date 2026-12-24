<script lang="ts">
  import type { Snippet } from 'svelte';
  import { badgeName, badgeText, type BadgeValue } from './badge.js';

  type Props = BadgeValue & { children?: Snippet };
  let { children, ...badge }: Props = $props();
  const kind = $derived(badge.count !== undefined ? 'count' : badge.dot !== undefined ? 'dot' : 'label');
  const name = $derived(badgeName(badge));
</script>

{#snippet marker()}
  <span class="ob-badge" data-kind={kind} role="img" aria-label={name} title={name}>{badgeText(badge)}</span>
{/snippet}

{#if children}
  <span class="ob-badge-anchor">
    {@render children()}
    {@render marker()}
  </span>
{:else}
  {@render marker()}
{/if}
