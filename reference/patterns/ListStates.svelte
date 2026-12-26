<script lang="ts">
  import { onDestroy } from 'svelte';
  import { Button, List, Notice, SearchField, Switch } from '@chrisjobando/obando-ui/svelte';

  const id = $props.id();
  const books = [
    { id: 'garden', label: 'The Secret Garden', detail: 'Frances Hodgson Burnett' },
    { id: 'island', label: 'Treasure Island', detail: 'Robert Louis Stevenson' },
    { id: 'women', label: 'Little Women', detail: 'Louisa May Alcott' }
  ];
  let query = $state('');
  let submitted = $state('');
  let failNext = $state(false);
  let phase = $state<'ready' | 'loading' | 'error'>('ready');
  let timer: ReturnType<typeof setTimeout> | undefined;
  onDestroy(() => clearTimeout(timer));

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
    const fail = failNext;
    failNext = false;
    phase = 'loading';
    document.getElementById(id)?.focus();
    timer = setTimeout(() => phase = fail ? 'error' : 'ready', 800);
  }
</script>

<form class="ob-stack" onsubmit={event => { event.preventDefault(); search(query); }}>
  <SearchField {id} label="Search books" name="query" placeholder="Book title"
    bind:value={() => query, edit} />
  <div class="ob-cluster">
    <Button type="submit" busy={phase === 'loading'}>Search</Button>
    <Switch label="Fail next search" bind:checked={failNext} disabled={phase === 'loading'} />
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
