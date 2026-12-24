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
  <Dropdown label="Account" variant="secondary" chevron={false}>
    {#snippet trigger()}
      <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
        <circle cx="12" cy="7" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0Z" />
      </svg>
    {/snippet}
    <div class="ob-stack">
      <strong>Alex Rivera</strong>
      <span>3 books on loan</span>
      <a href="#Accordion">Loan and renewal policies</a>
    </div>
  </Dropdown>
</div>
