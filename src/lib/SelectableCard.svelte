<script lang="ts">
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import { touchPress } from './interactions.js';

  type Props = Omit<HTMLButtonAttributes, 'aria-pressed'> & { selected: boolean };
  let { selected, children, type = 'button', class: classes, ...attrs }: Props = $props();
</script>

<button {...attrs} {type} class={['ob-card', classes]} aria-pressed={selected} {@attach touchPress}>
  <span>{@render children?.()}</span>
</button>
