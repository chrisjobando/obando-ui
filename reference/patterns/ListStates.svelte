<script lang="ts">
  import { Button, List, Notice, SearchField } from '@chrisjobando/obando-ui/svelte';

  let { choice }: { choice: string } = $props();
  const id = $props.id();
  const books = [
    { id: 'garden', label: 'The Secret Garden', detail: 'Frances Hodgson Burnett' },
    { id: 'island', label: 'Treasure Island', detail: 'Robert Louis Stevenson' },
    { id: 'women', label: 'Little Women', detail: 'Louisa May Alcott' }
  ];
  // Each state starts from a search that produces it.
  const searches: Record<string, string> = { loading: 'Garden', empty: 'Dune', error: 'Garden' };
  let query = $derived(searches[choice] ?? '');
  let submitted = $derived(searches[choice] ?? '');
  let phase = $derived<'ready' | 'loading' | 'error'>(choice === 'loading' ? 'loading' : choice === 'error' ? 'error' : 'ready');
  let timer: ReturnType<typeof setTimeout> | undefined;
  $effect(() => {
    void choice;
    return () => clearTimeout(timer);
  });

  const results = $derived(books.filter(book => book.label.toLowerCase().includes(submitted.toLowerCase())));
  const kind = $derived(phase !== 'ready' ? phase : results.length ? 'info' : 'empty');
  const target = $derived(submitted ? `for “${submitted}”` : 'the library');
  const messages = $derived({
    info: `Showing ${results.length} of ${books.length} books.`,
    loading: `Searching ${target}…`,
    empty: `No books match “${submitted}”.`,
    error: `Could not search ${target}. Try again.`
  });

  function edit(next: string) {
    clearTimeout(timer);
    query = next;
    submitted = '';
    phase = 'ready';
  }

  function search(value: string) {
    if (phase === 'loading') return;
    submitted = value.trim();
    phase = 'loading';
    document.getElementById(id)?.focus();
    timer = setTimeout(() => phase = 'ready', 800);
  }
</script>

<form class="ob-stack" onsubmit={event => { event.preventDefault(); search(query); }}>
  <SearchField {id} label="Search books" name="query" placeholder="Book title"
    bind:value={() => query, edit} />
  <div class="ob-cluster">
    <Button type="submit" busy={phase === 'loading'}>Search</Button>
  </div>
  <Notice {kind}>{messages[kind]}</Notice>
  {#if kind === 'error'}
    <Button onclick={() => search(submitted)}>Retry</Button>
  {:else if kind === 'info'}
    <List label="Search results" items={results} />
  {/if}
</form>

<style>
  form { overflow-wrap: anywhere; }
</style>
