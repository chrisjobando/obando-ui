<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion';
  import Button from '../src/lib/Button.svelte';
  import Select from '../src/lib/Select.svelte';
  import ControlStudy from './ControlStudy.svelte';
  import { accents, type Config, type Theme } from './model';
  import { caretReveal, magneticPress, trackFieldFocus } from './motion';

  let { theme }: { theme: Theme } = $props();
  let tabStyle = $state('segment');
  let accent = $state<Config['accent']>('violet');
  let resetCount = $state(0);

  const tabStyles = [
    { label: 'Sliding segment', value: 'segment' },
    { label: 'Sliding underline', value: 'underline' },
    { label: 'Separate keys', value: 'keys' }
  ];
</script>

<main class="studio">
  <header class="studio-toolbar">
    <div>
      <h2>Interaction studio</h2>
      <p>Try the controls, then change the tab style or accent.</p>
      {#if prefersReducedMotion.current}
        <p class="lab-motion-note" role="status">Reduced motion is on.</p>
      {/if}
    </div>
    <div class="studio-tools">
      <Select label="Tab style" options={tabStyles} bind:value={tabStyle} />
      <Select label="Accent" options={accents} bind:value={accent} />
      <Button variant="secondary" onclick={() => resetCount++}>Reset controls</Button>
    </div>
  </header>

  <div class="studio-grid interaction-grid" data-tab-style={tabStyle}>
    <section class="lab-preview studio-column ob-refined-motion" aria-label="Interactive controls"
      data-surface="layered" data-direction="refined" data-interaction="magnetic"
      data-theme={theme} data-accent={accent} data-secondary="outlined"
      use:magneticPress use:trackFieldFocus use:caretReveal>
      {#key resetCount}<ControlStudy />{/key}
    </section>
  </div>
</main>
