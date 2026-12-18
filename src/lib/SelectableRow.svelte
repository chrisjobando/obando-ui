<script lang="ts">
  import type { HTMLButtonAttributes } from 'svelte/elements';
  type Props = Omit<HTMLButtonAttributes, 'type' | 'aria-pressed'> & { selected: boolean };
  let { selected, children, class: classes, ...attrs }: Props = $props();
</script>

<button {...attrs} type="button" class={['ob-row', classes]} aria-pressed={selected}>
  <span class="ob-indicator" aria-hidden="true">
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M3 10l5 5 9-10" />
    </svg>
  </span>
  <span class="ob-row-content">{@render children?.()}</span>
</button>
