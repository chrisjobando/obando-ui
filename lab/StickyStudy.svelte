<script lang="ts">
  import Button from '../src/lib/Button.svelte';
  import Checkbox from '../src/lib/Checkbox.svelte';
  import Dropdown from '../src/lib/Dropdown.svelte';

  let decks = $state([
    { name: 'Sunforge', wins: 18, games: 25, picked: true },
    { name: 'Low Tide', wins: 9, games: 15, picked: true },
    { name: 'Nightfall', wins: 14, games: 28, picked: false },
    { name: 'Briar Pact', wins: 13, games: 20, picked: false },
    { name: 'Ash Choir', wins: 7, games: 16, picked: false },
    { name: 'Cold Front', wins: 21, games: 30, picked: false },
    { name: 'Gold Rush', wins: 12, games: 20, picked: false },
    { name: 'Echo Vale', wins: 5, games: 12, picked: false },
    { name: 'Ironwood', wins: 16, games: 25, picked: false },
    { name: 'Salt Flats', wins: 11, games: 20, picked: false }
  ]);

  let open = $state(false);
  let seasoned = $state(false);
  let winning = $state(false);
  const visible = $derived(decks.filter(deck =>
    (!seasoned || deck.games >= 20) && (!winning || deck.wins / deck.games >= 0.6)
  ));
  const picks = $derived(visible.filter(deck => deck.picked));
  const wins = $derived(picks.reduce((sum, deck) => sum + deck.wins, 0));
  const games = $derived(picks.reduce((sum, deck) => sum + deck.games, 0));
</script>

<section class="deck-scroll" aria-label="Deck comparison">
  <div class="deck-heading" data-open={open}>
    <h3>{visible.length} decks</h3>
    <Dropdown label="Filters" bind:open>
      {#snippet children(close)}
        <div class="filters">
          <Checkbox label="20+ games" bind:checked={seasoned} />
          <Checkbox label="60%+ wins" bind:checked={winning} />
          <Button onclick={close}>Done</Button>
        </div>
      {/snippet}
    </Dropdown>
  </div>

  <div class="comparison-bar" role="status">
    {#if games}
      <strong>{picks.length} {picks.length === 1 ? 'pick' : 'picks'}</strong>
      <span>Win rate <strong>{Math.round(100 * wins / games)}%</strong></span>
    {:else}
      Pick decks to compare
    {/if}
  </div>

  <ul aria-label="Deck records">
    {#each visible as deck (deck.name)}
      <li>
        <Checkbox label={deck.name} bind:checked={deck.picked} />
        <span>{deck.wins}–{deck.games - deck.wins}</span>
        <strong>{Math.round(100 * deck.wins / deck.games)}%</strong>
      </li>
    {/each}
  </ul>
</section>

<style>
  .deck-scroll {
    --heading-height: 60px;
    --bar-height: 44px;
    isolation: isolate;
    height: 286px;
    overflow: auto;
    overscroll-behavior: contain;
    scroll-padding-top: calc(var(--heading-height) + var(--bar-height));
    background: var(--ob-surface);
    color: var(--ob-text);
    font: 400 .875rem/1.4 var(--ob-body);
    font-variant-numeric: tabular-nums;
  }

  .deck-heading, .comparison-bar, li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--ob-space-2);
    padding-inline: var(--ob-space-3);
  }

  .deck-heading {
    position: sticky;
    top: 0;
    z-index: 1;
    height: var(--heading-height);
    background: var(--ob-surface);
  }

  /* The panel's own z-index can't escape the sticky heading. */
  .deck-heading[data-open="true"] { z-index: 3; }

  .deck-heading :global(.ob-dropdown) {
    width: 9.5rem;
    padding: var(--ob-space-3);
  }

  .filters {
    display: grid;
    font-size: .875rem;
  }

  h3 {
    margin: 0;
    font: 600 1.125rem/1.2 var(--ob-heading);
  }

  .comparison-bar {
    position: sticky;
    top: var(--heading-height);
    z-index: 2;
    min-height: var(--bar-height);
    background: color-mix(in srgb, var(--ob-accent) 25%, var(--ob-surface));
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li + li { border-top: 1px solid var(--ob-surface-line); }
  li span { margin-inline-start: auto; color: var(--ob-muted); }
  li strong { min-width: 4ch; text-align: end; }
</style>
