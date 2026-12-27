<script lang="ts">
  import { lineMotion } from './momentum.js';
  import type { NavigationProps } from './navigation.js';
  import { navigationLinks } from './TopNav.svelte';

  let { label, items, current, onnavigate, onNavigate }: NavigationProps = $props();
  const index = $derived(items.findIndex(item => item.href === current));
</script>

<nav class="ob-bottom" aria-label={label} style:--ob-current={index}
  use:lineMotion={index}>
  {@render navigationLinks(items, index, onnavigate ?? onNavigate, undefined, true)}
</nav>
