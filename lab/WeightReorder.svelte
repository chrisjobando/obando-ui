<script lang="ts">
  import ReorderableList from '../src/lib/ReorderableList.svelte';
  import { initialComics } from './model';

  let { weighted }: { weighted: boolean } = $props();
  let items = $state(initialComics.map(({ id, title }) => ({ id, label: title })));
</script>

<div class="weight-reorder" data-weighted={weighted}>
  <ReorderableList label="Reading order" bind:items />
</div>

<style>
  .weight-reorder { padding: var(--ob-space-2); }
  .weight-reorder[data-weighted=false] :global(.ob-order) { --ob-order-motion: 0; }
</style>
