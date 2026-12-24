<script lang="ts">
  import Button from '../src/lib/Button.svelte';
  import Select from '../src/lib/Select.svelte';
  import SurfaceStudy from './SurfaceStudy.svelte';
  import { accents, type Config, type Theme } from './model';
  import { caretReveal, magneticPress, trackFieldFocus } from './motion';

  let { theme }: { theme: Theme } = $props();
  const uid = $props.id();
  let accent = $state<Config['accent']>('violet');
  let dots = $state(2);
  const dotsLabel = $derived(dots === 0 ? '0% (off)' : `${dots}%`);
  let resetCount = $state(0);

  const surfaces = [
    { id: 'layered', name: 'Layered', description: 'A muted 1px edge separates layers.' },
    { id: 'balanced', name: 'Balanced', description: 'A 2px edge with a slight offset.' },
    { id: 'dimensional', name: 'Dimensional', description: 'A 3px accent edge adds depth.' }
  ];
</script>

<main class="studio surface-studio">
  <header class="studio-toolbar">
    <div>
      <h2>Surface studio</h2>
      <p>Choose a series, edit its card or open Details to compare depth.</p>
    </div>
    <div class="studio-tools">
      <Select label="Accent" options={accents} bind:value={accent} />
      <div class="lab-range surface-dots">
        <label for="{uid}-dots">Container dots<output for="{uid}-dots">{dotsLabel}</output></label>
        <input id="{uid}-dots" type="range" min="0" max="4" step="1" bind:value={dots}
          aria-label="Container dots" aria-valuetext={dotsLabel} />
      </div>
      <Button variant="secondary" onclick={() => resetCount++}>Reset samples</Button>
    </div>
  </header>

  <div class="surface-grid">
    {#each surfaces as surface (surface.id)}
      <section class="lab-preview surface-panel ob-refined-motion" aria-label={surface.name}
        data-surface={surface.id} data-direction="refined" data-interaction="magnetic"
        data-theme={theme} data-accent={accent} data-secondary="outlined"
        style:--ob-dither={dots / 100} use:magneticPress={true} use:trackFieldFocus={true} use:caretReveal={true}>
        <header class="surface-heading">
          <h3>{surface.name}</h3>
          {#if surface.id === 'layered'}<span class="study-baseline">Baseline</span>{/if}
          <p>{surface.description}</p>
        </header>
        {#key resetCount}<SurfaceStudy direction={surface.name} />{/key}
      </section>
    {/each}
  </div>
</main>
