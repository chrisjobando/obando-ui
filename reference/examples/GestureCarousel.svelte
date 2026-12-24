<script lang="ts">
  import { Button, GestureCarousel } from '@chrisjobando/obando-ui/svelte';

  let index = $state(0);
  const books = [
    { id: 'garden', label: 'The Secret Garden', author: 'Frances Hodgson Burnett' },
    { id: 'island', label: 'Treasure Island', author: 'Robert Louis Stevenson' },
    { id: 'women', label: 'Little Women', author: 'Louisa May Alcott' }
  ];
</script>

<div class="ob-stack">
  <GestureCarousel label="Featured books" role="slider" slides={books} bind:index>
    {#snippet slide(book: (typeof books)[number])}
      <div class="ob-caption">{book.label}<br /><small>{book.author}</small></div>
    {/snippet}
  </GestureCarousel>
  <div class="ob-cluster">
    <Button variant="secondary" disabled={index === 0} onclick={() => index--}>Previous</Button>
    <span role="status">{index + 1} / {books.length}</span>
    <Button variant="secondary" disabled={index === books.length - 1} onclick={() => index++}>Next</Button>
  </div>
</div>
