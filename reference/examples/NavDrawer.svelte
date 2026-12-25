<script lang="ts">
  import { NavDrawer, TextField } from '@chrisjobando/obando-ui/svelte';

  const items = [
    { label: 'Library', href: './style-lab.html#navigation', badge: { count: 17 },
      icon: 'M4 4v16M8 4v16M12 6v14M16 5l4 15' },
    { label: 'Reading list', href: './style-lab.html#navigation/reading-list',
      icon: 'M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4-6 4Z' },
    { label: 'Activity', href: './style-lab.html#navigation/activity', icon: 'M2 12h5l3-9 4 18 3-9h5' }
  ];
  let current = $state(items[0].href);
  let open = $state(false);
  let query = $state('');
  const destination = $derived(items.find(item => item.href === current)!);
  const books = [
    { title: 'The Secret Garden', author: 'Frances Hodgson Burnett', detail: 'On your shelf · Due January 8' },
    { title: 'Treasure Island', author: 'Robert Louis Stevenson', detail: 'Ready to borrow · 240 pages' },
    { title: 'Little Women', author: 'Louisa May Alcott', detail: 'In your reading list · 449 pages' }
  ];
  const visibleBooks = $derived(books.filter(book => `${book.title} ${book.author}`.toLowerCase().includes(query.toLowerCase())));

  function onNavigate(item: { href: string }, event: MouseEvent) {
    event.preventDefault();
    current = item.href;
  }
</script>

<div class="reading-room ob-surface">
  <header class="room-header ob-cluster">
    <div class="ob-stack" inert={open}>
      <strong>Reading Room</strong>
      <span>Your books, at your pace.</span>
    </div>
    <NavDrawer label="Reading Room" {items} {current} {onNavigate} bind:open />
  </header>
  <section class="room-content ob-stack" inert={open} aria-label={destination.label}>
    <h3 aria-live="polite">{destination.label}</h3>
    {#if current === items[2].href}
      <p>Your recent reading</p>
      <ul class="room-list">
        <li><strong>Returned The Time Machine</strong><span>Yesterday · Back on the shelf</span></li>
        <li><strong>Started The Secret Garden</strong><span>December 23 · Bookmark at page 42</span></li>
      </ul>
    {:else}
      <TextField label="Find a book" placeholder="Title or author" bind:value={query} />
      <p>{current === items[0].href ? '17 books on your shelf. Here are three to read next.' : 'Books you saved for a quiet afternoon.'}</p>
      <ul class="room-list">
        {#each visibleBooks as book (book.title)}
          <li><strong>{book.title}</strong><span>{book.author}</span><small>{book.detail}</small></li>
        {:else}
          <li>No books match your search.</li>
        {/each}
      </ul>
    {/if}
  </section>
</div>

<style>
  .reading-room { position: relative; min-height: 26rem; padding: 0; overflow: clip; }
  .room-header { justify-content: space-between; gap: var(--ob-gap); padding: var(--ob-space-4); border-bottom: 1px solid var(--ob-surface-line, var(--ob-line)); }
  .room-header .ob-stack { gap: var(--ob-space-1); }
  .room-header strong { font: 650 1.25rem var(--ob-heading); }
  .room-header span, .room-content > p, .room-list span, .room-list small { color: var(--ob-muted); }
  .room-header span { font-size: .875rem; }
  .room-content { padding: var(--ob-space-4); }
  h3 { margin: 0; font: 650 1.25rem var(--ob-heading); }
  .room-list { list-style: none; padding: 0; margin: 0; }
  .room-list li { display: grid; gap: var(--ob-space-1); padding-block: var(--ob-space-3); }
  .room-list li + li { border-top: 1px solid var(--ob-surface-line, var(--ob-line)); }
  .room-list small { font-size: .8125rem; }
</style>
