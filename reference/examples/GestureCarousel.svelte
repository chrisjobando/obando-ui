<script lang="ts">
  import { Button, GestureCarousel, Switch } from '@chrisjobando/obando-ui/svelte';

  let index = $state(0);
  let vertical = $state(false);
  const books = [
    { id: 'garden', label: 'The Secret Garden', author: 'Frances Hodgson Burnett' },
    { id: 'island', label: 'Treasure Island', author: 'Robert Louis Stevenson' },
    { id: 'women', label: 'Little Women', author: 'Louisa May Alcott' }
  ];
</script>

<div class="ob-stack" style:--ob-gesture-height="8rem">
  <Switch label="Vertical slides" bind:checked={vertical} />
  <GestureCarousel label="Featured books" role="slider" slides={books} bind:index
    orientation={vertical ? 'vertical' : 'horizontal'}>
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
