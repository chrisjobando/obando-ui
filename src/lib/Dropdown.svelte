<script lang="ts">
  import type { Snippet } from 'svelte';
  import Disclosure from './internal/Disclosure.svelte';

  let { label, open = $bindable(false), disabled = false, trigger, chevron = true, variant, children }: {
    label: string;
    open?: boolean;
    disabled?: boolean;
    trigger?: Snippet;
    chevron?: boolean;
    variant?: 'primary' | 'secondary';
    children: Snippet<[close: () => void]>;
  } = $props();
</script>

<Disclosure {label} bind:open {disabled} {trigger} {chevron} {variant} {children} />
