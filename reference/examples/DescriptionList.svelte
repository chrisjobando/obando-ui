<script lang="ts">
  import { DescriptionList, RadioGroup, Select } from '@chrisjobando/obando-ui/svelte';
  import { selectionMotion } from '@chrisjobando/obando-ui/refined';

  const uid = $props.id();
  const comics = [
    { id: 'orbit', title: 'The Last Orbit', initials: 'LO', publisher: 'Northstar Press', year: 2026, issues: 12, unread: 4, gaps: '#7' },
    { id: 'paper', title: 'Paper City', initials: 'PC', publisher: 'Field Notes Comics', year: 2025, issues: 8, unread: 8, gaps: 'None' },
    { id: 'signal', title: 'Signal / Noise', initials: 'SN', publisher: 'Northstar Press', year: 2026, issues: 6, unread: 0, gaps: '#3–4' },
    { id: 'night', title: 'Night Orchard', initials: 'NO', publisher: 'Small Hours', year: 2024, issues: 5, unread: 2, gaps: 'None' }
  ];
  const options = comics.map(({ id, title }) => ({ value: id, label: title }));
  const layouts = [
    { value: 'paired', label: 'Paired' },
    { value: 'stacked', label: 'Stacked' }
  ];
  let selectedId = $state(comics[0].id);
  let layout = $state<'paired' | 'stacked'>('paired');
  const current = $derived(comics.find(comic => comic.id === selectedId) ?? comics[0]);
  const items = $derived([
    { label: 'Publisher', value: current.publisher },
    { label: 'Year', value: current.year },
    { label: 'Collected', value: `${current.issues} issues` },
    { label: 'Unread', value: current.unread },
    { label: 'Missing issues', value: current.gaps }
  ]);
</script>

<div class="sample ob-stack">
  <div class="controls ob-cluster">
    <Select label="Series" {options} bind:value={selectedId} {@attach selectionMotion} />
    <RadioGroup label="Detail layout" name="{uid}-layout" segmented options={layouts} bind:value={layout} />
  </div>

  <section class="ob-surface ob-stack" aria-labelledby={uid}>
    <header>
      <span class="cover" aria-hidden="true">{current.initials}</span>
      <div>
        <h4 id={uid}>{current.title}</h4>
        <p role="status">{current.issues - current.unread} of {current.issues} read</p>
      </div>
    </header>
    <DescriptionList label={current.title} {items} {layout} embedded />
  </section>
</div>

<style>
  .sample, section { grid-template-columns: minmax(0, 1fr); }
  .sample { gap: var(--ob-space-4); }
  .controls { align-items: flex-end; column-gap: var(--ob-space-5); }
  .controls :global(.ob-field) { width: min(100%, 14rem); }
  .controls :global(.ob-radios) { width: min(100%, 12rem); }
  .controls :global(.ob-segments) { display: grid; margin-block-start: var(--ob-space-2); }
  .controls :global(.ob-control), .controls :global(.ob-segments) { min-height: 50px; }
  section {
    --ob-section: clamp(var(--ob-space-4), 3vw, var(--ob-space-6));
    overflow-wrap: anywhere;
    font-variant-numeric: tabular-nums;
  }
  header {
    display: flex;
    align-items: center;
    gap: var(--ob-space-3);
    padding-block-end: var(--ob-space-4);
    border-block-end: 1px solid var(--ob-surface-line);
  }
  .cover {
    box-sizing: border-box;
    display: grid;
    place-items: center;
    flex: none;
    width: 43px;
    height: 57px;
    border: 1px solid var(--ob-line);
    border-inline-start-width: 4px;
    border-radius: 2px 5px 5px 2px;
    background: color-mix(in srgb, var(--ob-accent) 28%, var(--ob-surface));
    font: 600 1.0625rem/1 var(--ob-heading);
  }
  h4 { margin: 0; font: 600 1.25rem/1.25 var(--ob-heading); letter-spacing: -.025em; }
  p { margin: var(--ob-space-1) 0 0; color: var(--ob-muted); font-size: .875rem; line-height: 1.4; }
</style>
