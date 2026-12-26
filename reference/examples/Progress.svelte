<script lang="ts">
  import { Button, List, Notice, Progress, RadioGroup } from '@chrisjobando/obando-ui/svelte';

  const uid = $props.id();
  const items = [
    { id: 'orbit', label: 'The Last Orbit', detail: 'Northstar Press', meta: '4 unread' },
    { id: 'paper', label: 'Paper City', detail: 'Field Notes Comics', meta: '8 unread' },
    { id: 'signal', label: 'Signal / Noise', detail: 'Northstar Press', meta: 'All read' },
    { id: 'night', label: 'Night Orchard', detail: 'Small Hours', meta: '2 unread' }
  ];
  const start = 40;
  const tickMs = 80;
  const captions = {
    ready: `${items.length} series`, paused: 'Paused', running: 'Loading series…',
    cancelled: 'Cancelled', loaded: `${items.length} series loaded`
  };

  let mode = $state('determinate');
  let phase = $state<keyof typeof captions>('ready');
  let percent = $state(start);
  const inProgress = $derived(phase === 'ready' || phase === 'paused' || phase === 'running');
  const playLabel = $derived(phase === 'ready' ? 'Run trial' : phase === 'running' ? 'Pause'
    : phase === 'paused' ? 'Resume' : 'Replay');
  const known = $derived(mode === 'determinate' || phase === 'loaded');

  function previewProgress() {
    percent = start;
    phase = 'ready';
  }

  function changeMode(next: string) {
    mode = next;
    if (!inProgress) previewProgress();
  }

  function toggleRun() {
    if (!inProgress) percent = 0;
    phase = phase === 'running' ? 'paused' : 'running';
  }

  function cancelOrPreview() {
    if (inProgress) phase = 'cancelled';
    else previewProgress();
  }

  function runTrial() {
    const timer = window.setInterval(() => {
      percent = Math.min(100, percent + 2);
      if (percent === 100) phase = 'loaded';
    }, tickMs);
    return () => window.clearInterval(timer);
  }
</script>

<svelte:document onvisibilitychange={() => {
  if (document.hidden && phase === 'running') phase = 'paused';
}} />

<div class="progress-demo">
  <div class="controls">
    <RadioGroup label="Progress type" name="{uid}-type" segmented
      options={[{ value: 'determinate', label: 'Determinate' }, { value: 'indeterminate', label: 'Indeterminate' }]}
      bind:value={() => mode, changeMode} />
    <div class="actions">
      <Button onclick={toggleRun}>{playLabel}</Button>
      <Button variant="secondary" disabled={phase === 'ready'} onclick={cancelOrPreview}>
        {inProgress ? 'Cancel' : 'Show progress'}
      </Button>
    </div>
  </div>

  <section class="shelf ob-surface" aria-labelledby="{uid}-shelf" data-phase={phase}>
    <header>
      <svg class="books" width="26" height="26" aria-hidden="true" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.75" stroke-linejoin="round">
        <path d="M3 4h4v16H3zM7 4h4v16H7zM13 6l4-1 4 14-4 1zM3 8h4m0 8h4" />
      </svg>
      <div class="shelf-heading">
        <h4 id="{uid}-shelf">Comic Desk shelf</h4>
        <span role="status">{captions[phase]}</span>
      </div>
      {#if phase !== 'cancelled'}
        {#if known}
          <strong class="percentage" aria-hidden="true">{percent}%</strong>
        {:else}
          <span>No estimate</span>
        {/if}
      {/if}
    </header>

    {#if phase === 'cancelled'}
      <Notice kind="empty">No series were loaded.</Notice>
    {:else}
      <div class="rail" style:--step="{percent ? tickMs : 0}ms" {@attach phase === 'running' && runTrial}>
        <Progress label="Loading series" value={known ? percent : undefined} paused={phase === 'paused'} />
      </div>
    {/if}

    {#if phase === 'loaded'}
      <div class="content">
        <div class="results">
          <List label="Comic Desk shelf" {items} embedded />
        </div>
      </div>
    {/if}
  </section>
</div>

<style>
  .progress-demo {
    container-type: inline-size;
    inline-size: min(100%, 36rem);
    margin-inline: auto;
    overflow-wrap: anywhere;
  }
  .controls, .actions { display: grid; }
  .controls {
    grid-template-columns: minmax(0, 1fr);
    align-items: end;
    gap: var(--ob-space-3) var(--ob-space-5);
    margin-block-end: var(--ob-space-5);
  }
  .controls :global(legend) { margin-block-end: var(--ob-space-2); }
  .controls :global(.ob-segments) { display: grid; min-block-size: 44px; }
  .actions { grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); align-items: center; gap: var(--ob-space-2); }
  @media (pointer: coarse) {
    .actions { min-block-size: 50px; }
  }
  @container (width < 17rem) {
    .controls :global(.ob-segments) { --ob-space-3: var(--ob-space-1); }
  }
  @container (width >= 33rem) {
    .controls { grid-template-columns: minmax(0, 1fr) auto; }
    .actions { inline-size: 14rem; }
  }

  .shelf {
    container-type: inline-size;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--ob-space-5);
    padding: clamp(var(--ob-space-4), 4cqi, var(--ob-space-6));
  }
  header { display: flex; align-items: center; gap: var(--ob-space-3); }
  .books, .percentage { flex: none; color: var(--ob-focus); }
  .shelf-heading { margin-inline-end: auto; display: grid; gap: var(--ob-space-1); }
  h4 { margin: 0; font: 600 1.25rem/1.15 var(--ob-heading); letter-spacing: -.025em; }
  header span { font-size: .875rem; color: var(--ob-muted); }
  .percentage { font: 600 1.625rem/1.2 var(--ob-heading); font-variant-numeric: tabular-nums; }
  [data-phase=loaded] :is(.percentage, .books, [role=status]) { color: var(--ob-success); }
  @container (width < 19rem) {
    .books { display: none; }
    .percentage { font-size: 1.375rem; }
  }

  /* Match the trial's update cadence without timing the public component. */
  [data-phase=ready] .rail { --ob-meter-time: var(--ob-drawer); }
  [data-phase=running] .rail, [data-phase=loaded] .rail { --ob-meter-time: var(--step); --ob-ease: linear; }
  .content {
    padding-block-start: var(--ob-space-4);
    border-block-start: 1px solid var(--ob-surface-line);
  }
  .results {
    transition: var(--ob-still, opacity var(--ob-tab-time) var(--ob-ease));
    @starting-style { opacity: 0; }
  }
</style>
