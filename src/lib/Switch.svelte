<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import Checkbox from './Checkbox.svelte';

  type Props = Omit<ComponentProps<typeof Checkbox>, 'role' | 'indeterminate'>;
  let { checked = $bindable(false), ...attrs }: Props = $props();
</script>

<Checkbox {...attrs} role="switch" bind:checked />
