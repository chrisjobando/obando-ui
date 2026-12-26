<script lang="ts">
  import { fromAction } from 'svelte/attachments';
  import { MediaQuery } from 'svelte/reactivity';
  import Button from '../src/lib/Button.svelte';
  import Select from '../src/lib/Select.svelte';
  import Switch from '../src/lib/Switch.svelte';
  import { motionPreference } from '../src/lib/internal/motion';
  import { refinedHybrid } from '../src/lib/refined';
  import DirectionalPress from './DirectionalPress.svelte';
  import DragControls from './DragControls.svelte';
  import FluidMotion from './FluidMotion.svelte';
  import SwipeNavigation from './SwipeNavigation.svelte';
  import TouchButtons from './TouchButtons.svelte';
  import WeightReorder from './WeightReorder.svelte';
  import WeightTracks from './WeightTracks.svelte';
  import type { Theme } from './model';

  let { theme }: { theme: Theme } = $props();
  const uid = $props.id();
  const studies = [
    { value: '#touch', label: 'Button feedback', component: TouchButtons },
    { value: '#touch/direction', label: 'Directional press', component: DirectionalPress },
    { value: '#touch/controls', label: 'Drag controls', component: DragControls },
    { value: '#touch/navigation', label: 'Swipe navigation', component: SwipeNavigation }
  ];
  const weights = ([
    { kind: 'bottom-nav', label: 'BottomNav', hint: 'Swipe between views and watch the line above the icons.' },
    { kind: 'carousel', label: 'Carousel', hint: 'Drag halfway, pause, then reverse. Watch the active dot stretch and round off.' },
    { kind: 'segments', label: 'Segmented controls', hint: 'Slide between text sizes. The highlight stretches toward the next size without moving the labels.' },
    { kind: 'switch', label: 'Switch', hint: 'Drag the Bold text thumb slowly. Watch it compress halfway across and round out as it lands.' },
    { kind: 'side-nav', label: 'SideNav', hint: 'Go from Library to Finished and back. Watch the leading edge of the highlight thicken as it moves.' },
    { kind: 'stepper', label: 'Stepper', hint: 'Go from Recap to Discuss and back. Watch the pulse travel along the line.' },
    { kind: 'reorder', label: 'ReorderableList', hint: 'Hold a grip to lift the title. Drag it to a new slot and release, or press Escape to put it back.' },
    { kind: 'pagination', label: 'Pagination', hint: 'Try page 2, then page 5. Watch the highlight reach toward the next number.' }
  ] as const).map(item => ({ ...item, value: `#touch/weight/${item.kind}` }));
  const fluidStudies = ([
    { marker: 'underline', label: 'TopNav underline' },
    { marker: 'bottom-nav', label: 'BottomNav underline' },
    { marker: 'dot', label: 'Carousel dot' },
    { marker: 'pulse', label: 'Stepper pulse' }
  ] as const).map(item => ({ ...item, value: `#touch/fluid/${item.marker}` }));
  const options = [
    { label: 'Touch studies', options: studies },
    { label: 'Weight transfer', options: weights },
    { label: 'Fluid motion', options: fluidStudies }
  ];
  const hover = new MediaQuery('(hover: hover)');
  const motion = new MediaQuery(motionPreference);
  let hash = $state(location.hash);
  const study = $derived.by(() => {
    for (const group of options) {
      const match = group.options.find(item => item.value === hash);
      if (match) return match;
    }
    return studies[0];
  });
  let weight = $state(true);
  const weighted = $derived(weight && motion.current);
  let slow = $state(false);
  const slowMotion = $derived(slow && motion.current);
  let lastInput = $state('—');
  let replay = $state(0);

  function readPointer(event: PointerEvent) {
    lastInput = event.pointerType || 'unknown';
  }

  function resetTrial() {
    replay++;
    weight = true;
    slow = false;
    lastInput = '—';
  }
</script>

<svelte:window onhashchange={() => { hash = location.hash; resetTrial(); }} />

<main class="touch-studio ob-refined ob-honeycomb" data-theme={theme} aria-labelledby="{uid}-title"
  {@attach fromAction(refinedHybrid)}>
  <div class="workbench">
    <header class="studio-toolbar">
      <div>
        <h2 id="{uid}-title">Touch studio</h2>
        <p role="status">Last input: {lastInput} · Hover: {hover.current ? 'yes' : 'no'}</p>
      </div>
      <div class="studio-tools">
        <Select label="Study" {options} value={study.value}
          onchange={event => location.hash = event.currentTarget.value} />
        <Button variant="secondary" onclick={resetTrial}>Reset trial</Button>
      </div>
    </header>

    <section class="ob-surface" aria-label={study.label}
      onpointerdowncapture={readPointer} onpointermovecapture={readPointer}
      onkeydowncapture={() => lastInput = 'keyboard'}>
      {#key replay}
        {#if 'component' in study}
          <study.component />
        {:else if 'marker' in study}
          <FluidMotion marker={study.marker} label={study.label} />
        {:else}
          <div class="ob-stack">
            <div class="weight-heading">
              <h3>{study.label}</h3>
              <div class="ob-cluster">
                <Switch label={study.kind === 'reorder' ? 'Lift and drop' : 'Weight transfer'} disabled={!motion.current}
                  bind:checked={() => weighted, (value: boolean) => weight = value} />
                {#if ['side-nav', 'stepper', 'reorder', 'pagination'].includes(study.kind)}
                  <Switch label="Slow motion" disabled={!motion.current}
                    bind:checked={() => slowMotion, (value: boolean) => slow = value} />
                {/if}
              </div>
            </div>
            <p class="study-status">{study.hint}</p>
            {#if !motion.current}
              <p class="study-status" role="status">Your display settings turn off the extra motion.</p>
            {/if}
            {#if study.kind === 'bottom-nav' || study.kind === 'carousel'}
              <SwipeNavigation kind={study.kind} {weighted} />
            {:else if study.kind === 'segments' || study.kind === 'switch'}
              <DragControls kind={study.kind} {weighted} />
            {:else}
              <div class="timed" data-slow={slowMotion}>
                {#if study.kind === 'reorder'}
                  <WeightReorder {weighted} />
                {:else}
                  <WeightTracks kind={study.kind} {weighted} />
                {/if}
              </div>
            {/if}
          </div>
        {/if}
      {/key}
    </section>

    {#if window.self === window.top}
      <p class="guide study-status">
        <a href={'?preview' + study.value}>Size preview</a>
        <span>To turn clicks into taps, run <code>pnpm lab:touch</code> or choose a phone in Chrome Device Mode (F12).</span>
      </p>
    {/if}
  </div>
</main>

<style>
  main.touch-studio { max-width: none; padding-bottom: var(--ob-section); background-color: transparent; }
  .workbench { max-width: 40rem; margin-inline: auto; }
  .studio-toolbar > :first-child { flex: 1 1 12rem; }
  .studio-tools { flex: 1 1 17rem; justify-content: end; }
  .studio-tools :global(.ob-field) { flex: 1; min-width: 10rem; }
  section { --ob-section: clamp(var(--ob-space-3), 4vw, var(--ob-space-6)); }
  .weight-heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; column-gap: var(--ob-gap); }
  .weight-heading .ob-cluster { gap: 0 var(--ob-space-2); }
  .timed[data-slow=true] { --ob-momentum: 4; --ob-tab-time: 760ms; }
  .guide { display: flex; align-items: center; gap: var(--ob-space-4); padding-block-start: var(--ob-space-4); text-wrap: pretty; }
  a { display: inline-flex; align-items: center; min-height: 44px; flex: none; color: var(--ob-focus); font-weight: 600; text-underline-offset: .2em; }
  a:focus-visible { outline: 2px solid var(--ob-focus); outline-offset: 2px; }
</style>
