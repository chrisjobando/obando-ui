<script lang="ts">
  import type { HTMLButtonAttributes } from 'svelte/elements';

  type Props = HTMLButtonAttributes & { variant?: 'primary' | 'secondary'; busy?: boolean };
  let { children, type = 'button', variant = 'primary', busy = false, disabled, class: classes, ...attrs }: Props = $props();
</script>

<button {...attrs} {type} class={['ob-button', classes]} data-variant={variant}
  disabled={disabled || busy} aria-busy={busy || undefined}>
  <span>{@render children?.()}</span>
</button>
