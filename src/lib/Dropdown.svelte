<script lang="ts">
  import type { Snippet } from 'svelte';
  import Disclosure from './internal/Disclosure.svelte';

  let { label, open = $bindable(false), disabled = false, children }: {
    label: string;
    open?: boolean;
    disabled?: boolean;
    children: Snippet<[close: () => void]>;
  } = $props();
</script>

<Disclosure {label} bind:open {disabled} chevron {children} />
