<script lang="ts">
  import type { HTMLAnchorAttributes } from 'svelte/elements';

  type Props = HTMLAnchorAttributes & { href: string; standalone?: boolean };
  let { children, standalone = false, class: classes, ...attrs }: Props = $props();
</script>

<a {...attrs} class={['ob-link', classes]} data-standalone={standalone || undefined}>{@render children?.()}</a>
