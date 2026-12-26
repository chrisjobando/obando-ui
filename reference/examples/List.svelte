<script lang="ts">
  import { List, Switch } from '@chrisjobando/obando-ui/svelte';

  const books = [
    { id: 'garden', label: 'The Secret Garden', detail: 'Frances Hodgson Burnett', meta: 'Available' },
    { id: 'island', label: 'Treasure Island', detail: 'Robert Louis Stevenson', meta: 'On loan' },
    { id: 'women', label: 'Little Women', detail: 'Louisa May Alcott', meta: 'On hold' }
  ];
  let showAuthors = $state(true);
  const items = $derived(showAuthors ? books : books.map(({ detail, ...book }) => book));
</script>

<div class="ob-stack">
  <Switch label="Show authors" bind:checked={showAuthors} />
  <List label="Reading list" {items} />
</div>
