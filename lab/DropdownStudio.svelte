<script lang="ts">
  import Button from '../src/lib/Button.svelte';
  import Checkbox from '../src/lib/Checkbox.svelte';
  import Dropdown from '../src/lib/Dropdown.svelte';
  import Switch from '../src/lib/Switch.svelte';
  import { refinedHybrid } from '../src/lib/refined';
  import type { Theme } from './model';

  let { theme }: { theme: Theme } = $props();

  const books = [
    { cover: 0, title: 'The Ferry Home', author: 'Mira Chen', available: true, favorite: true, owned: true },
    { cover: 1, title: 'Orchard Road', author: 'Jon Bell', available: false, favorite: true, owned: false },
    { cover: 2, title: 'A Map of Rain', author: 'Elena Voss', available: true, favorite: false, owned: true },
    { cover: 3, title: 'Winter Radio', author: 'Samir Shah', available: true, favorite: true, owned: false },
    { cover: 4, title: 'The Last Kiln', author: 'Ada Ruiz', available: false, favorite: false, owned: true },
    { cover: 5, title: 'North of June', author: 'Theo Marsh', available: true, favorite: false, owned: false }
  ];
  const empty = { available: false, favorite: false, owned: false };

  let slow = $state(false);
  let open = $state(true);
  let applied = $state.raw(empty);
  let pending = $state({ ...empty });
  let count = $derived(Object.values(applied).filter(Boolean).length);
  let visible = $derived(books.filter(book =>
    (!applied.available || book.available) &&
    (!applied.favorite || book.favorite) &&
    (!applied.owned || book.owned)
  ));

  function setOpen(next: boolean) {
    pending = { ...applied };
    open = next;
  }

  function clear() {
    pending = { ...empty };
  }

  function apply(close: () => void) {
    applied = { ...pending };
    close();
  }

  function reset() {
    slow = false;
    applied = empty;
    clear();
  }
</script>

<main class="dropdown-studio ob-refined" data-theme={theme} data-slow={slow}
  aria-label="Dropdown playground" use:refinedHybrid>
  <div class="dropdown-workbench">
    <div class="dropdown-heading">
      <h2>Dropdown</h2>
      <p>Choose filters, then select Apply to see books that match them all.</p>
    </div>
    <div class="lab-actions">
      <Switch label="Slow motion" bind:checked={slow} />
      <Button variant="secondary" onclick={reset}>Reset</Button>
    </div>

    <section class="dropdown-shelf ob-surface">
      <div class="dropdown-toolbar">
        <h3>Reading list</h3>
        <span role="status">{visible.length} {visible.length === 1 ? 'book' : 'books'}</span>
        <Dropdown label={count ? `Filters (${count})` : 'Filters'} bind:open={() => open, setOpen}>
          {#snippet children(close)}
            <div class="dropdown-options">
              <Checkbox label="Available" bind:checked={pending.available} />
              <Checkbox label="Favorites" bind:checked={pending.favorite} />
              <Checkbox label="Owned" bind:checked={pending.owned} />
            </div>
            <div class="dropdown-actions">
              <Button variant="secondary" onclick={clear}>Clear all</Button>
              <Button variant="primary" onclick={() => apply(close)}>Apply</Button>
            </div>
          {/snippet}
        </Dropdown>
      </div>

      <ul class="dropdown-books">
        {#each visible as book (book.cover)}
          <li>
            <span class="dropdown-cover" aria-hidden="true" data-cover={book.cover}></span>
            <span class="dropdown-book">
              <strong>{book.title}</strong>
              <small>{book.author}</small>
            </span>
            <span class="dropdown-meta">
              {book.available ? 'Available' : 'On loan'}{book.favorite ? ' · Favorite' : ''}{book.owned ? ' · Owned' : ''}
            </span>
          </li>
        {/each}
      </ul>
    </section>
  </div>
</main>
