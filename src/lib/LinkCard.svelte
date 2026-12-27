<script lang="ts">
  import type { HTMLAnchorAttributes } from 'svelte/elements';
  import { touchPress } from './interactions.js';

  type Props = HTMLAnchorAttributes & { href: string };
  let { children, class: classes, ...attrs }: Props = $props();
</script>

<a {...attrs} class={['ob-card', 'ob-link-card', classes]} {@attach touchPress}>
  <span>
    <span>{@render children?.()}</span>
    <svg class="ob-link-card-arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6" /></svg>
  </span>
</a>
