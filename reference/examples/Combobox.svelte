<script lang="ts">
  import { Badge, Combobox, List } from '@chrisjobando/obando-ui/svelte';

  const books = [
    { value: 'garden', label: 'The Secret Garden', detail: 'Frances Hodgson Burnett' },
    { value: 'island', label: 'Treasure Island', detail: 'Robert Louis Stevenson', keywords: 'pirates' },
    { value: 'women', label: 'Little Women' }
  ];
  let readingList = $state<{ id: string; label: string; detail?: string }[]>([]);
  const options = $derived(books.map(book => ({
    ...book, disabled: readingList.some(item => item.id === book.value)
  })));
</script>

<div class="ob-stack">
  <Combobox label="Add to reading list" placeholder="Title or keyword" {options}
    optionsLabel="Browse books" listLabel="Book suggestions" emptyMessage="No books found."
    onpick={({ value, label, detail }) => readingList.push({ id: value, label, detail })} />
  <div class="ob-cluster" role="status">
    <strong>Reading list</strong>
    <Badge count={readingList.length} />
  </div>
  <List label="Reading list" items={readingList} />
</div>
