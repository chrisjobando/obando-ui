<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import Dialog from './Dialog.svelte';

  type Props = Omit<ComponentProps<typeof Dialog>, 'placement'>;
  let { title, open = $bindable(false), element = $bindable(), children, oncancel, onclose, closeIcon }: Props = $props();
</script>

<Dialog {title} bind:open bind:element {oncancel} {onclose} {closeIcon} placement="end" {children} />
