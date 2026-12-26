<script lang="ts">
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import { touchPress } from './interactions.js';

  type Props = HTMLButtonAttributes & { variant?: 'primary' | 'secondary'; busy?: boolean };
  let { children, type = 'button', variant = 'primary', busy = false, disabled, class: classes, ...attrs }: Props = $props();
</script>

<button {...attrs} {type} class={['ob-button', classes]} data-variant={variant}
  disabled={disabled || busy} aria-busy={busy || undefined} {@attach touchPress}>
  <span>{@render children?.()}</span>
</button>
