<script lang="ts">
  import { Button, Checkbox, Dropdown } from '@chrisjobando/obando-ui/svelte';

  let available = $state(false);
  let favorites = $state(false);
  let summary = $state('All books');

  function apply(close: () => void) {
    summary = [available && 'Available', favorites && 'Favorites'].filter(Boolean).join(' and ') || 'All books';
    close();
  }
</script>

<div class="ob-cluster">
  <Dropdown label="Filters">
    {#snippet children(close)}
      <div class="ob-stack">
        <Checkbox label="Available" bind:checked={available} />
        <Checkbox label="Favorites" bind:checked={favorites} />
        <Button onclick={() => apply(close)}>Apply</Button>
      </div>
    {/snippet}
  </Dropdown>
  <span role="status">{summary}</span>
</div>
