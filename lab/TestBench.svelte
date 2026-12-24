<script lang="ts">
  import Button from '../src/lib/Button.svelte';
  import { refinedHybrid } from '../src/lib/refined';
  import type { Theme } from './model';
  import SelectStudy from './SelectStudy.svelte';
  import ShortlistStudy from './ShortlistStudy.svelte';
  import StickyStudy from './StickyStudy.svelte';
  import ValidationStudy from './ValidationStudy.svelte';

  let { theme }: { theme: Theme } = $props();
  let revision = $state(0);
</script>

<main class="test-bench ob-refined ob-honeycomb" data-theme={theme} use:refinedHybrid>
  <div class="studio-toolbar">
    <h2>Component test bench</h2>
    <Button variant="secondary" onclick={() => revision++}>Reset all examples</Button>
  </div>
  {#key revision}
    <div class="studies">
      <section class="ob-surface" aria-labelledby="bench-rows">
        <h3 id="bench-rows">ReorderableList</h3>
        <p>Drag a grip or use its arrow keys. Preview or remove a pick without changing the order.</p>
        <ShortlistStudy />
      </section>
      <section class="ob-surface" aria-labelledby="bench-validation">
        <h3 id="bench-validation">Accordion</h3>
        <p>Choose Save setup with the section closed. It should open and put the cursor in the missing field.</p>
        <ValidationStudy />
      </section>
      <section class="ob-surface" aria-labelledby="bench-select">
        <h3 id="bench-select">Select</h3>
        <p>Try each dropdown independently.</p>
        <SelectStudy />
      </section>
      <section class="ob-surface" aria-labelledby="bench-dropdown">
        <h3 id="bench-dropdown">Dropdown</h3>
        <p>Open Filters and change a choice over the sticky bar. Press Escape to return to the Filters button.</p>
        <StickyStudy />
      </section>
    </div>
  {/key}
</main>

<style>
  main.test-bench {
    max-width: none;
    padding-bottom: var(--ob-section);
    background-color: transparent;
  }
  .studio-toolbar, .studies { max-width: 74rem; margin-inline: auto; }
  .studies {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 26rem), 1fr));
    gap: clamp(14px, 2vw, 24px);
  }
  section {
    --ob-section: clamp(14px, 2vw, 24px);
    min-width: 0;
  }
  section h3 { font-size: 21px; }
  section > p {
    margin: 6px 0 18px;
    color: var(--ob-muted);
    text-wrap: pretty;
  }
</style>
