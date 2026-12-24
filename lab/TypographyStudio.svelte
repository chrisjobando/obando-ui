<script lang="ts">
  import Button from '../src/lib/Button.svelte';
  import Select from '../src/lib/Select.svelte';
  import { densities, initialComics, type Theme } from './model';
  import { caretReveal, magneticPress, selectionMotion } from './motion';

  let { theme }: { theme: Theme } = $props();
  const uid = $props.id();
  const comic = initialComics[0];
  const presets = [
    { id: 'editorial', title: 'Editorial', fonts: 'Outfit headings · IBM Plex Sans text',
      density: 'comfortable', heading: 650, body: 400 },
    { id: 'desk', title: 'Desk view', fonts: 'IBM Plex Sans throughout',
      density: 'compact', heading: 550, body: 450 }
  ];

  function defaults() {
    return presets.map(({ density, heading, body }) => ({ density, heading, body }));
  }
  let samples = $state(defaults());
</script>

<main class="studio lab-studies">
  <header class="studio-toolbar">
    <div>
      <h2>Typography studio</h2>
      <p>Compare the same reading notes. Adjust spacing and type weight in either sample.</p>
    </div>
    <div class="studio-tools">
      <Button variant="secondary" onclick={() => samples = defaults()}>Reset samples</Button>
    </div>
  </header>

  <div class="lab-study-grid">
    {#each presets as preset, index (preset.id)}
      {@const sample = samples[index]}
      {@const id = `${uid}-${preset.id}`}
      <section class="lab-preview studio-column ob-refined-motion" aria-labelledby={id} data-surface="layered"
        data-theme={theme} data-direction="refined" data-interaction="magnetic" use:magneticPress={true} use:caretReveal={true}>
        <header class="study-heading">
          <h3 {id}>{preset.title}</h3>
          {#if preset.id === 'editorial'}<span class="study-baseline">Baseline</span>{/if}
          <p>{preset.fonts}</p>
        </header>
        <div class="type-controls">
          <Select label="Density" options={densities} bind:value={sample.density} {@attach selectionMotion} />
          <div class="lab-range">
            <label for="{id}-heading">Heading weight<output for="{id}-heading">{sample.heading}</output></label>
            <input id="{id}-heading" aria-label="Heading weight" type="range"
              min="500" max="700" step="50" bind:value={sample.heading} />
          </div>
          <div class="lab-range">
            <label for="{id}-body">Body weight<output for="{id}-body">{sample.body}</output></label>
            <input id="{id}-body" aria-label="Body weight" type="range"
              min="400" max="500" step="25" bind:value={sample.body} />
          </div>
        </div>
        <article class="type-notes" data-setting={preset.id} data-spacing={sample.density}
          style:--title-weight={sample.heading} style:--copy-weight={sample.body}>
          <header>
            <p class="type-kicker">Comic Desk / Reading notes</p>
            <h4>{comic.title}</h4>
            <p class="type-credit">{comic.publisher} · {comic.year} · {comic.issues} issues</p>
          </header>
          <p>Every night, the crew picks up the same eight seconds of music. This time, someone on the station hums the next three notes.</p>
          <section>
            <h5>For the next discussion</h5>
            <p>Look at the window in the final panel. The reflection shows an empty chair where Ana was sitting. When did she leave the room?</p>
          </section>
          <dl>
            <div><dt>Next issue</dt><dd>#{comic.issues - comic.unread + 1} · Night shift</dd></div>
            <div><dt>Reading group</dt><dd>Saturday, 10:30 am</dd></div>
          </dl>
        </article>
      </section>
    {/each}
  </div>
</main>
