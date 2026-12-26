<script lang="ts">
  import Button from '../src/lib/Button.svelte';
  import { initialComics } from './model';

  const uid = $props.id();
  const [book] = initialComics;
  const lastPage = 100;
  let page = $state(12);
</script>

<div class="ob-stack">
  <header>
    <h3>Directional press</h3>
    <p class="study-status">Touch opposite corners of Next page. Mouse clicks keep the standard press.</p>
  </header>

  <div class="book ob-cluster">
    <div class="lab-comic-row">
      <span class="lab-comic-cover" aria-hidden="true">{book.initials}</span>
      <div>
        <strong>{book.title}</strong>
        <p class="study-status" role="status">Page {page} of {lastPage}</p>
      </div>
    </div>
    <Button variant="secondary" disabled={page === 1} onclick={() => page--}>Previous</Button>
  </div>

  <div class="comparison">
    {#each ['Standard', 'Directional'] as name (name)}
      <div class={['column', { standard: name === 'Standard' }]} role="group" aria-labelledby="{uid}-{name}">
        <h4 id="{uid}-{name}">{name}</h4>
        <Button disabled={page === lastPage} onclick={() => page++}>Next page</Button>
      </div>
    {/each}
  </div>
</div>

<style>
  .book { justify-content: space-between; }
  .study-status { font-variant-numeric: tabular-nums; }
  .comparison {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--ob-gap) var(--ob-space-8);
    padding: var(--ob-space-4) var(--ob-space-3) var(--ob-space-2);
    border-block-start: 1px solid var(--ob-surface-line);
  }
  .column {
    display: grid;
    grid-row: span 2;
    grid-template-rows: subgrid;
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
    text-align: center;
    overflow-wrap: anywhere;
  }
  .column :global(.ob-button) { width: min(100%, 9rem); }

  .standard { --ob-shift: 0px; }
</style>
