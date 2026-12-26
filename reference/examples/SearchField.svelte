<script lang="ts">
  import { List, Notice, SearchField } from '@chrisjobando/obando-ui/svelte';

  const books = [
    { id: 'garden', label: 'The Secret Garden', detail: 'Frances Hodgson Burnett' },
    { id: 'island', label: 'Treasure Island', detail: 'Robert Louis Stevenson' },
    { id: 'women', label: 'Little Women', detail: 'Louisa May Alcott' },
    { id: 'time', label: 'The Time Machine', detail: 'H. G. Wells' }
  ];
  let query = $state('');
  const term = $derived(query.trim().toLowerCase());
  const matches = $derived(books.filter(book => book.label.toLowerCase().includes(term)));
</script>

<div class="ob-stack">
  <SearchField label="Search books" placeholder="Enter a title" bind:value={query}
    count={matches.length} total={books.length} resultLabel="books" />
  {#if matches.length}
    <List label="Matching books" items={matches} />
  {:else}
    <Notice kind="empty">No books match your search. Try another title.</Notice>
  {/if}
</div>
