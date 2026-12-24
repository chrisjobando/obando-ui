<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion';
  import Button from '../src/lib/Button.svelte';
  import Select from '../src/lib/Select.svelte';
  import ControlStudy from './ControlStudy.svelte';
  import { accents, type Config, type Theme } from './model';
  import { caretReveal, magneticPress, trackFieldFocus } from './motion';

  let { theme, showEarlier }: { theme: Theme; showEarlier: boolean } = $props();
  let tabStyle = $state('segment');
  let accent = $state<Config['accent']>('violet');
  let resetCount = $state(0);

  const tabStyles = [
    { label: 'Sliding segment', value: 'segment' },
    { label: 'Sliding underline', value: 'underline' },
    { label: 'Separate keys', value: 'keys' }
  ];
  const directions = [
    { id: 'refined', name: 'Refined Hybrid', description: 'Gentle pull, crisp accent edges.' },
    { id: 'subtle', name: 'Subtle tactile', description: 'A low lift and a light press.' },
    { id: 'hybrid', name: 'Hybrid', description: 'Magnetic actions, quiet fields.' },
    { id: 'mechanical', name: 'Mechanical', description: 'Crisp edges and a deep press.' }
  ];
</script>

<main class="studio">
  <header class="studio-toolbar">
    <div>
      <h2>Interaction studio</h2>
      <p>Hover, hold and toggle the same controls in each column.</p>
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

  <div class="studio-grid" data-tab-style={tabStyle} data-earlier={showEarlier}>
    {#each directions as direction (direction.id)}
      <section class="lab-preview studio-column" aria-label={direction.name}
        class:ob-refined-motion={direction.id === 'refined'}
        hidden={direction.id === 'mechanical' && !showEarlier}
        data-surface={direction.id === 'refined' ? 'layered' : undefined}
        data-direction={direction.id} data-interaction="magnetic" data-theme={theme}
        data-accent={accent} data-secondary="outlined" use:magneticPress={true} use:trackFieldFocus={true}
        use:caretReveal={direction.id === 'refined'}>
        <header class="study-heading">
          <h3>{direction.name}</h3>
          {#if direction.id === 'refined'}<span class="study-baseline">Baseline</span>{/if}
          <p>{direction.description}</p>
        </header>
        {#key resetCount}<ControlStudy refined={direction.id === 'refined'} />{/key}
      </section>
    {/each}
  </div>
</main>
