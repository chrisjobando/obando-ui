<script lang="ts">
  import { SelectableCard } from '@chrisjobando/obando-ui/svelte';

  const books = [
    { id: 'jane-eyre', title: 'Jane Eyre', author: 'Charlotte Brontë' },
    { id: 'little-women', title: 'Little Women', author: 'Louisa May Alcott' }
  ];
  let selected = $state(books[0].id);
</script>

<div class="ob-cards" role="group" aria-label="Next book">
  {#each books as book (book.id)}
    <SelectableCard selected={selected === book.id} onclick={() => selected = book.id}>
      <strong>{book.title}</strong> {book.author}
    </SelectableCard>
  {/each}
</div>
