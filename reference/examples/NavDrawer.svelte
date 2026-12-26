<script lang="ts">
  import { List, NavDrawer, Notice, SearchField } from '@chrisjobando/obando-ui/svelte';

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
    { id: 'garden', label: 'The Secret Garden', detail: 'Frances Hodgson Burnett', meta: 'On your shelf · Due January 8' },
    { id: 'island', label: 'Treasure Island', detail: 'Robert Louis Stevenson', meta: 'Ready to borrow · 240 pages' },
    { id: 'women', label: 'Little Women', detail: 'Louisa May Alcott', meta: 'In your reading list · 449 pages' }
  ];
  const activity = [
    { id: 'returned', label: 'Returned The Time Machine', detail: 'Yesterday · Back on the shelf' },
    { id: 'started', label: 'Started The Secret Garden', detail: 'December 23 · Bookmark at page 42' }
  ];
  const visibleBooks = $derived(books.filter(book =>
    `${book.label} ${book.detail}`.toLowerCase().includes(query.toLowerCase())
  ));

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
      <List label="Recent reading" items={activity} embedded />
    {:else}
      <SearchField label="Find a book" placeholder="Title or author" bind:value={query}
        count={visibleBooks.length} total={books.length} resultLabel="books" />
      {#if !query}
        <p>{current === items[0].href ? '17 books on your shelf. Here are three to read next.' : 'Books you saved for a quiet afternoon.'}</p>
      {/if}
      {#if visibleBooks.length}
        <List label={destination.label} items={visibleBooks} embedded />
      {:else}
        <Notice kind="empty">No books match your search.</Notice>
      {/if}
    {/if}
  </section>
</div>

<style>
  .reading-room { position: relative; min-height: 26rem; padding: 0; overflow: clip; }
  .room-header { justify-content: space-between; gap: var(--ob-gap); padding: var(--ob-space-4); border-bottom: 1px solid var(--ob-surface-line, var(--ob-line)); }
  .room-header .ob-stack { gap: var(--ob-space-1); }
  .room-header strong { font: 650 1.25rem var(--ob-heading); }
  .room-header span, .room-content > p { color: var(--ob-muted); }
  .room-header span { font-size: .875rem; }
  .room-content { padding: var(--ob-space-4); }
  h3 { margin: 0; font: 650 1.25rem var(--ob-heading); }
</style>
