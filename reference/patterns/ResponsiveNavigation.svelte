<script lang="ts">
  import { List, NavDrawer, Notice, SearchField, SideNav } from '@chrisjobando/obando-ui/svelte';

  let { choice }: { choice: string } = $props();
  const items = [
    { label: 'Library', href: '#library', icon: 'M4 4v16M8 4v16M12 6v14M16 5l4 15' },
    { label: 'Favorites', href: '#favorites', icon: 'M12 3l2.8 5.7 6.3.9-4.6 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2-4.6-4.4 6.3-.9Z' }
  ];
  const books = [
    { id: 'garden', label: 'The Secret Garden', detail: 'Frances Hodgson Burnett', favorite: true },
    { id: 'island', label: 'Treasure Island', detail: 'Robert Louis Stevenson', favorite: false },
    { id: 'women', label: 'Little Women', detail: 'Louisa May Alcott', favorite: true }
  ];

  let wide = $state(false);
  // Changing the layout closes the drawer but keeps the destination and search.
  let open = $derived.by(() => { void choice; return false; });
  const sidebar = $derived(wide && choice === 'sidebar');
  let current = $state(items[0].href);
  let query = $state('');
  const destination = $derived(items.find(item => item.href === current)!);
  const term = $derived(query.trim().toLowerCase());
  const visible = $derived(books.filter(book =>
    (current === '#library' || book.favorite) &&
    `${book.label} ${book.detail}`.toLowerCase().includes(term)
  ));

  function resize(width: number) {
    const hasRoom = width >= 560;
    if (wide === hasRoom) return;
    wide = hasRoom;
    open = false;
  }

  function onnavigate(item: { href: string }, event: MouseEvent) {
    event.preventDefault();
    current = item.href;
  }
</script>

<div class="responsive-navigation ob-stack" bind:clientWidth={null, resize}>
  {#if choice === 'sidebar' && !wide}
    <p class="hint">There isn’t room for a sidebar here, so the links move behind Menu.</p>
  {/if}
  <div class={['room ob-surface', { sidebar }]}>
    {#if sidebar}
      <SideNav label="Books" {items} {current} {onnavigate} collapsible={false} />
    {:else}
      <header class="ob-cluster">
        <strong inert={open}>Reading Room</strong>
        <NavDrawer label="Books" {items} {current} {onnavigate} bind:open={() => open, value => open = value} />
      </header>
    {/if}
    <section class="ob-stack" aria-label={destination.label} inert={open}>
      <h3 aria-live="polite">{destination.label}</h3>
      <SearchField label="Find a book" placeholder="Title or author" bind:value={query}
        count={visible.length} resultLabel={visible.length === 1 ? 'book' : 'books'} />
      {#if visible.length}
        <List label={destination.label} items={visible} embedded />
      {:else}
        <Notice kind="empty">No books match your search.</Notice>
      {/if}
    </section>
  </div>
</div>

<style>
  .responsive-navigation { container-type: inline-size; width: 100%; }
  .room { position: relative; min-height: 18rem; padding: 0; overflow: clip; }
  .sidebar { display: flex; }
  header { justify-content: space-between; padding: var(--ob-space-2) var(--ob-space-4); border-bottom: 1px solid var(--ob-surface-line); }
  section { flex: 1; align-content: start; padding: var(--ob-space-4); }
  h3 { margin: 0; font: 650 1.25rem/1.25 var(--ob-heading); }
  .hint { margin: 0; color: var(--ob-muted); font-size: .875rem; text-wrap: pretty; }
</style>
