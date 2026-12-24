<script lang="ts">
  import Notice from '../src/lib/Notice.svelte';
  import Select from '../src/lib/Select.svelte';
  import { selectionMotion } from '../src/lib/refined';

  const uid = $props.id();
  const cards = [
    { value: '', label: 'Choose a card', disabled: true },
    { value: 'strike', label: 'Strike' },
    { value: 'guard', label: 'Guard' }
  ];
  const games = [
    { value: '1', label: 'Game 1', result: 'Won in 6 turns' },
    { value: '2', label: 'Game 2', result: 'Lost in 9 turns' },
    { value: '3', label: 'Game 3 (unavailable)' }
  ];

  let card = $state('');
  let strikes = $state(0);
  let guards = $state(0);
  let game = $state(games[0].value);
  let loaded = $state(games[0]);
  let failed = $state(false);

  function addCard() {
    if (card === 'strike') strikes++;
    if (card === 'guard') guards++;
    card = '';
  }

  function loadGame() {
    const next = games.find(entry => entry.value === game);
    if (!next?.result) {
      game = loaded.value;
      failed = true;
      return;
    }
    loaded = next;
    failed = false;
  }
</script>

<div class="study">
  <div class="scenario">
    <p id="{uid}-card-hint">Choose <strong>Strike</strong> twice. Each time, the count should go up by one and the dropdown should return to <strong>Choose a card</strong>.</p>
    <Select id="{uid}-card" label="Add card" options={cards} bind:value={card} onchange={addCard}
      aria-describedby="{uid}-card-hint" {@attach selectionMotion} />
    <output for="{uid}-card" aria-label="Deck">Strike × {strikes} · Guard × {guards}</output>
  </div>
  <div class="scenario">
    <p id="{uid}-game-hint">Choose <strong>Game 2</strong>, then <strong>Game 3 (unavailable)</strong>. You should see an error, but Game 2 and its result should stay visible.</p>
    <Select id="{uid}-game" label="Game history" options={games} bind:value={game} onchange={loadGame}
      aria-describedby={failed ? `${uid}-error ${uid}-game-hint` : `${uid}-game-hint`} {@attach selectionMotion} />
    <output for="{uid}-game" aria-label="Loaded game">{loaded.label} · {loaded.result}</output>
    {#if failed}
      <div id="{uid}-error">
        <Notice kind="error">Game 3 is unavailable. Choose another game.</Notice>
      </div>
    {/if}
  </div>
</div>

<style>
  .study {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
    gap: var(--ob-space-5);
  }

  .scenario {
    display: grid;
    align-content: start;
    min-width: 0;
    gap: var(--ob-space-2);
  }

  p { font-size: .875rem; }

  output {
    color: var(--ob-muted);
    font: 400 .875rem/1.45 var(--ob-body);
    font-variant-numeric: tabular-nums;
  }
</style>
