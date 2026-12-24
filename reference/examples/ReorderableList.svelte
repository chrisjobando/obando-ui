<script lang="ts">
  import { ReorderableList } from '@chrisjobando/obando-ui/svelte';

  type Book = { id: string; label: string; author: string };
  let books = $state<Book[]>([
    { id: 'garden', label: 'The Secret Garden', author: 'Frances Hodgson Burnett' },
    { id: 'island', label: 'Treasure Island', author: 'Robert Louis Stevenson' },
    { id: 'women', label: 'Little Women', author: 'Louisa May Alcott' }
  ]);
</script>

<div class="ob-stack">
  <ReorderableList label="Reading order" bind:items={books} />
  <p>Up next: {books[0].label} by {books[0].author}</p>
</div>
