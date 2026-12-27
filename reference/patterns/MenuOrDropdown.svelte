<script lang="ts">
  import { ActionMenu, Button, Checkbox, Dropdown, List } from '@chrisjobando/obando-ui/svelte';

  let { choice }: { choice: string } = $props();
  // Newest first. Filtering keeps this order unless the reader changes it.
  const books = [
    { id: 'garden', label: 'The Secret Garden', available: false, favorite: true },
    { id: 'island', label: 'Treasure Island', available: true, favorite: false },
    { id: 'women', label: 'Little Women', available: true, favorite: true }
  ].map(book => ({
    ...book, detail: book.available ? 'Available' : 'On loan', meta: book.favorite ? 'Favorite' : undefined
  }));
  const orders = ['Recently added', 'Alphabetical'];
  let sort = $state(orders[0]);
  const actions = orders.map(label => ({ label, run: () => sort = label }));

  const defaults = { available: false, favorites: false };
  let open = $state(false);
  let applied = $state.raw(defaults);
  let pending = $state({ ...defaults });
  const filters = $derived([applied.available && 'Available', applied.favorites && 'Favorites']
    .filter(Boolean).join(' and ') || 'All books');
  const visible = $derived.by(() => {
    const matches = books.filter(book =>
      (!applied.available || book.available) && (!applied.favorites || book.favorite)
    );
    if (sort === 'Alphabetical') matches.sort((a, b) => a.label.localeCompare(b.label));
    return matches;
  });

  function setOpen(next: boolean) {
    pending = { ...applied };
    open = next;
  }

  function apply(close: () => void) {
    applied = { ...pending };
    close();
  }
</script>

<div class="ob-stack">
  <div class="ob-cluster">
    {#if choice === 'dropdown'}
      <Dropdown label="Filters" bind:open={() => open, setOpen}>
        {#snippet children(close)}
          <div class="ob-stack">
            <Checkbox label="Available" bind:checked={pending.available} />
            <Checkbox label="Favorites" bind:checked={pending.favorites} />
            <Button onclick={() => apply(close)}>Apply</Button>
          </div>
        {/snippet}
      </Dropdown>
    {:else}
      <ActionMenu label="Sort by" {actions} chevron />
    {/if}
  </div>
  <span role="status">{filters} ({visible.length}) · {sort}</span>
  <List label="Reading list" items={visible} />
</div>
