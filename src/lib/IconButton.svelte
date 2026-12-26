<script lang="ts">
  import type { ComponentProps, Snippet } from 'svelte';
  import Button from './Button.svelte';

  type Props = Omit<ComponentProps<typeof Button>, 'children' | 'aria-label' | 'aria-labelledby'> & {
    label: string;
    showLabel?: boolean;
    /** A decorative, noninteractive icon. */
    children: Snippet;
  };
  let { label, showLabel = false, variant = 'secondary', children, class: classes, ...attrs }: Props = $props();
</script>

<Button {...attrs} {variant} class={['ob-icon-button', classes]} aria-label={label} data-labeled={showLabel || undefined}>
  <span class="icon" aria-hidden="true">{@render children()}</span>
  {#if showLabel}<span class="label">{label}</span>{/if}
</Button>

<style>
  .icon { display: grid; place-items: center; flex: none; }
  .label { min-inline-size: 0; white-space: normal; overflow-wrap: anywhere; text-wrap: balance; }
</style>
