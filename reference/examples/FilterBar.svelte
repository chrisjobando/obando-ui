<script lang="ts">
  import { FilterBar, List, Notice, Select, Switch } from '@chrisjobando/obando-ui/svelte';
  import { selectionMotion } from '@chrisjobando/obando-ui/refined';

  const options = [
    'Available', 'Unread', 'Favorites', 'Owned', 'Illustrated',
    'Mystery', 'Classics', 'Adventure', 'Large print', 'Audiobooks'
  ].map(label => ({ label, value: label }));
  const limits = [
    { value: 'none', label: 'No limit' },
    ...options.map((_, i) => ({ value: String(i + 1), label: i ? `${i + 1} chips` : '1 chip' }))
  ];
  const books = [
    { id: 'garden', label: 'The Secret Garden', tags: ['Available', 'Favorites', 'Owned', 'Illustrated'] },
    { id: 'island', label: 'Treasure Island', tags: ['Unread', 'Adventure', 'Classics', 'Audiobooks'] },
    { id: 'women', label: 'Little Women', tags: ['Available', 'Unread', 'Owned', 'Large print', 'Audiobooks'] },
    { id: 'moonstone', label: 'The Moonstone', tags: ['Mystery', 'Classics', 'Favorites'] }
  ].map(book => ({ ...book, detail: book.tags.join(', ') }));
  let selected = $state<string[]>([]);
  let limit = $state('none');
  let menu = $state(false);
  let fit = $state(true);
  const matches = $derived(books.filter(book => selected.every(value => book.tags.includes(value))));
</script>

<div class="filter-demo ob-layout ob-stack">
  <div class="settings ob-cluster" role="group" aria-label="Filter bar settings">
    <div class="limit">
      <Select label="Collapse after" options={limits} bind:value={limit} disabled={menu} {@attach selectionMotion} />
    </div>
    <div class="switches">
      <Switch label="Fit one row" bind:checked={fit} disabled={menu} />
      <Switch label="Menu only" bind:checked={menu} />
    </div>
  </div>

  <section class="reading-list ob-surface ob-stack">
    <header class="ob-cluster">
      <h3>Reading list</h3>
      <p role="status">{matches.length} of {books.length} books</p>
    </header>
    <FilterBar label="Book filters" {options} bind:selected mode={menu ? 'menu' : 'chips'}
      collapseAfter={limit === 'none' ? null : Number(limit)} fitOneRow={fit} />
    {#if matches.length}
      <List label="Filtered books" items={matches} embedded />
    {:else}
      <Notice kind="empty">No books match. Try removing a filter.</Notice>
    {/if}
  </section>
</div>

<style>
  .filter-demo { width: min(100%, 42rem); margin-inline: auto; }
  .filter-demo, .reading-list { grid-template-columns: minmax(0, 1fr); gap: var(--ob-section); }
  .settings { align-items: flex-end; gap: var(--ob-gap) var(--ob-section); }
  .limit { flex: 1 1 10rem; min-width: 0; }
  .switches { display: flex; min-width: 0; gap: clamp(var(--ob-gap), 4cqi, var(--ob-section)); }
  header { justify-content: space-between; }
  h3 { margin: 0; font: 650 1.25rem var(--ob-heading); }
  p { margin: 0; color: var(--ob-muted); font-size: .875rem; }
</style>
