<script lang="ts">
  import type { Snippet } from 'svelte';
  let { kind = 'info', children }: {
    kind?: 'info' | 'loading' | 'empty' | 'success' | 'error';
    children: Snippet;
  } = $props();
</script>

<div class="ob-notice" data-kind={kind} role={kind === 'error' ? 'alert' : 'status'}>
  {@render children()}
</div>
