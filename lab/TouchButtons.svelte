<script lang="ts">
  import Button from '../src/lib/Button.svelte';
  import IconButton from '../src/lib/IconButton.svelte';
  import Slider from '../src/lib/Slider.svelte';
  import Tooltip from '../src/lib/Tooltip.svelte';
  import { initialComics } from './model';

  const [book] = initialComics;
  const lastPage = 100;
  let page = $state(12);
  let bookmarked = $state(false);
</script>

<div class="book">
  <div class="lab-comic-row">
    <span class="lab-comic-cover" aria-hidden="true">{book.initials}</span>
    <div>
      <h3>{book.title}</h3>
      <p class="study-status" role="status">
        <span class="lab-sr-only">Page {page} of {lastPage}. </span>
        {bookmarked ? 'Bookmarked' : 'Not bookmarked'}
      </p>
    </div>
  </div>
  <Slider label="Page" min={1} max={lastPage} step={1} unit=" of {lastPage}" bind:value={page} />
</div>

<div class="comparison">
  {#each ['Before', '0.7.1'] as name (name)}
    {@const before = name === 'Before'}
    <div class={['column', { before }]} role="group" aria-label={name}>
      <h4>{name}</h4>
      <p>{before ? 'Press can start late.' : 'Press starts on contact.'}</p>
      <Button disabled={page === lastPage} onclick={() => page++}>Next page</Button>

      <p>{before ? 'Tint can linger after a tap.' : 'Tint clears on release.'}</p>
      <Button variant="secondary" disabled={page === 1} onclick={() => page--}>Previous</Button>

      <p>{before ? 'A tap also toggles the icon.' : 'Visible label (opt-in).'}</p>
      <Tooltip text={bookmarked ? 'Remove bookmark' : 'Save your place'}>
        {#snippet trigger(describe)}
          <IconButton {@attach describe} label="Bookmark" showLabel={!before} aria-pressed={bookmarked}
            onclick={() => bookmarked = !bookmarked}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
              <path d="M6 3h12v18l-6-4-6 4Z" />
            </svg>
          </IconButton>
        {/snippet}
      </Tooltip>
    </div>
  {/each}
</div>

<style>
  .book { display: flex; align-items: center; flex-wrap: wrap; gap: var(--ob-gap) var(--ob-section); }
  .book :global(.ob-slider) { flex: 1 1 14rem; }
  .comparison {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--ob-space-2) var(--ob-section);
    border-block-start: 1px solid var(--ob-surface-line);
    margin-block-start: var(--ob-gap);
    padding-block: var(--ob-space-4) var(--ob-space-8);
  }
  .column {
    display: grid;
    grid-row: span 7;
    grid-template-rows: subgrid;
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
    text-align: center;
    overflow-wrap: anywhere;
  }
  .column p { align-self: end; text-wrap: balance; color: var(--ob-muted); font-size: .875rem; }
  .column p + :global(.ob-button) { width: min(100%, 9rem); }
  .column p:not(:first-of-type) { padding-block-start: var(--ob-space-3); }
  .column :global(.ob-tooltip [role=tooltip]) {
    inset-inline-start: auto;
    left: 50%;
    transform: translateX(-50%);
    margin-block-start: var(--ob-space-1);
  }
  /* Only the historical sample relies on native :active and unguarded :hover. */
  .before { --ob-shift: 0px; }
  .before :global(.ob-button:enabled[data-ob-touch=down]:not(:active,[aria-pressed=true])) {
    --ob-depth: 0 1.5px var(--ob-edge);
    text-decoration: none;
  }
  .before :global(.ob-button[data-variant=secondary]:enabled:not(:hover,:active,[aria-pressed=true])) {
    background-color: transparent;
  }
  .before :global(.ob-button[data-variant=secondary]:enabled:hover) {
    background-color: var(--ob-button-tint);
  }
</style>
