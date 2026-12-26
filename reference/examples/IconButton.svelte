<script lang="ts">
  import { IconButton, Select, Switch, Tooltip, TooltipGroup } from '@chrisjobando/obando-ui/svelte';
  import { selectionMotion } from '@chrisjobando/obando-ui/refined';

  const uid = $props.id();
  const series = [
    { id: 'orbit', title: 'The Last Orbit', initials: 'LO', publisher: 'Northstar Press', year: 2026, issues: 12, unread: 4 },
    { id: 'paper', title: 'Paper City', initials: 'PC', publisher: 'Field Notes Comics', year: 2025, issues: 8, unread: 8 },
    { id: 'signal', title: 'Signal / Noise', initials: 'SN', publisher: 'Northstar Press', year: 2026, issues: 6, unread: 0 },
    { id: 'night', title: 'Night Orchard', initials: 'NO', publisher: 'Small Hours', year: 2024, issues: 5, unread: 2 }
  ];
  const options = series.map(({ id, title }) => ({ value: id, label: title }));
  const comics = $state(series.map(comic => ({
    ...comic, bookmarked: false, muted: false, restoreUnread: comic.unread || comic.issues
  })));
  let selectedId = $state(series[0].id);
  let showLabels = $state(false);
  const current = $derived(comics.find(comic => comic.id === selectedId) ?? comics[0]);
</script>

{#snippet action(label: string, path: string, pressed: boolean, onclick: () => void)}
  <Tooltip text={label}>
    {#snippet trigger(describe)}
      <IconButton {@attach describe} {label} showLabel={showLabels} aria-pressed={pressed} {onclick}>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none"
          stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">
          <path d={path} />
        </svg>
      </IconButton>
    {/snippet}
  </Tooltip>
{/snippet}

<div class="sample ob-stack">
  <div class="controls ob-cluster">
    <Select label="Series" {options} bind:value={selectedId} {@attach selectionMotion} />
    <Switch label="Show action labels" bind:checked={showLabels} />
  </div>

  <section class="ob-surface ob-stack" aria-labelledby={uid}>
    <header>
      <span class="cover" aria-hidden="true">{current.initials}</span>
      <div>
        <h4 id={uid}>{current.title}</h4>
        <p>{current.publisher} · {current.year}</p>
        <p role="status">
          {current.issues - current.unread} of {current.issues} read{current.bookmarked ? ' · Bookmarked' : ''}{current.muted ? ' · Alerts muted' : ''}
        </p>
      </div>
    </header>
    <div class={['actions', { labeled: showLabels }]} role="group" aria-label="Series actions">
      <TooltipGroup>
        {@render action('Bookmark series', 'M6 3h12v18l-6-4-6 4Z', current.bookmarked,
          () => current.bookmarked = !current.bookmarked)}
        {@render action('Mark as read', 'M4 12l5 5L20 6', current.unread === 0,
          () => current.unread = current.unread ? 0 : current.restoreUnread)}
        {@render action('Mute alerts', 'M3 3l18 18M9 5a6 6 0 0 1 9 5v4M6 8v5l-2 4h13M10 20h4', current.muted,
          () => current.muted = !current.muted)}
      </TooltipGroup>
    </div>
  </section>
</div>

<style>
  .sample, section { grid-template-columns: minmax(0, 1fr); gap: var(--ob-space-4); }
  .controls { align-items: flex-end; column-gap: var(--ob-space-5); }
  .controls :global(.ob-field) { width: min(100%, 14rem); }
  .controls :global(.ob-control), .controls :global(.ob-choice) { min-height: 50px; }
  section {
    --ob-section: clamp(var(--ob-space-4), 3vw, var(--ob-space-6));
    container-type: inline-size;
    overflow-wrap: anywhere;
    font-variant-numeric: tabular-nums;
  }
  header { display: flex; align-items: center; gap: var(--ob-space-3); }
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
  .actions {
    display: grid;
    grid-template-columns: repeat(3, max-content);
    gap: var(--ob-space-2);
    border-block-start: 1px solid var(--ob-surface-line);
    padding-block: var(--ob-space-4) var(--ob-space-6);
  }
  .actions.labeled { grid-template-columns: repeat(3, minmax(0, 10rem)); }
  .actions :global(.ob-tooltip) { display: grid; }
  .actions :global(.ob-tooltip:first-child [role=tooltip]) { left: auto; inset-inline-start: 0; translate: none; }
  @container (width < 31rem) {
    .labeled :global(.ob-icon-button) { padding-inline: var(--ob-space-3); }
    .labeled :global(.ob-icon-button > span) { flex-direction: column; }
  }
  @container (width < 18.5rem) {
    .actions.labeled { grid-template-columns: minmax(6rem, 1fr) repeat(2, minmax(0, 1fr)); gap: var(--ob-space-1); }
    .labeled :global(.ob-icon-button) { padding-inline: var(--ob-space-1); }
  }
</style>
