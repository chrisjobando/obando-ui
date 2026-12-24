<script lang="ts">
  import { lineMotion } from './momentum.js';
  import type { NavigationProps } from './navigation.js';
  import { navigationLinks } from './TopNav.svelte';

  let { label, items, current, onNavigate }: NavigationProps = $props();
  const index = $derived(items.findIndex(item => item.href === current));
</script>

<nav class="ob-bottom" aria-label={label} style:--ob-current={index}
  use:lineMotion={{ index, enabled: true, slow: false }}>
  {@render navigationLinks(items, index, onNavigate, undefined, true)}
</nav>
