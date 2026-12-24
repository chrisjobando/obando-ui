<script lang="ts">
  import { tick } from 'svelte';
  import Button from '../src/lib/Button.svelte';
  import DrillDown from '../src/lib/DrillDown.svelte';
  import { comics, publishers, total, type Comic } from './zoom';

  const modes = ['Drill-down', 'Density', 'Original tabs'] as const;
  const levels = ['Publishers', 'Series', 'Details'] as const;
  const densities = ['Compact', 'Summary', 'Issues'] as const;
  const id = $props.id();

  let mode = $state<typeof modes[number]>('Drill-down');
  let depth = $state(0);
  let publisher = $state.raw(publishers[0]);
  let density = $state(1);
  let level = $state<typeof levels[number]>('Series');
  let selected = $state.raw(comics[0]);
  const group = $derived(comics.filter(comic => comic.publisher === selected.publisher));

  const path = $derived([
    { id: 'library', label: 'Library' },
    { id: publisher.name, label: publisher.name },
    { id: selected.id, label: selected.title }
  ].slice(0, depth + 1));

  function select(comic: Comic) {
    selected = comic;
    publisher = publishers.find(item => item.name === comic.publisher)!;
    if (mode === 'Drill-down') depth = 2;
  }

  function revealSelection(list: HTMLElement) {
    const row = list.querySelector<HTMLElement>('[aria-pressed=true]');
    if (row && row.offsetTop + row.offsetHeight > list.clientHeight) list.scrollTop = row.offsetTop;
  }

  // Anchor the selection unless the reader has scrolled on to a different part of the list.
  async function changeDensity(next: number) {
    const list = document.getElementById(`${id}-list`);
    if (!list) return;
    const rows = Array.from(list.querySelectorAll<HTMLElement>('.ob-row'));
    const visible = rows.filter(row => row.offsetTop < list.scrollTop + list.clientHeight &&
      row.offsetTop + row.offsetHeight > list.scrollTop);
    const row = visible.find(row => row.matches('[aria-pressed=true]')) ?? visible[0];
    const offset = row ? row.offsetTop - list.scrollTop : 0;
    density = next;
    await tick();
    if (row?.parentElement) {
      const room = list.clientHeight - row.parentElement.offsetHeight;
      list.scrollTop = row.offsetTop - Math.max(0, Math.min(offset, room));
    }
  }
</script>

{#snippet cover(comic: Comic)}
  <span class="lab-comic-cover" aria-hidden="true">{comic.initials}</span>
{/snippet}

{#snippet issueList(comic: Comic)}
  <ol class="issues" aria-label="{comic.title} issues">
    {#each comic.entries as issue (issue.number)}
      <li data-state={issue.state} aria-label="{comic.title} #{issue.number}: {issue.state}">
        <strong>#{issue.number}</strong>
        {issue.state}
      </li>
    {/each}
  </ol>
{/snippet}

{#snippet publisherRows()}
  {#each publishers as item (item.name)}
    <button class="ob-row" type="button"
      data-drill-id={mode === 'Drill-down' ? item.name : undefined}
      aria-pressed={mode === 'Original tabs' ? item.name === selected.publisher : undefined}
      onclick={() => {
        if (mode === 'Drill-down') {
          publisher = item;
          depth = 1;
        } else if (item.name !== selected.publisher) select(item.titles[0]);
      }}>
      <span><strong>{item.name}</strong><small>{item.titles.length} series · {total(item.titles, 'issues')} issues</small></span>
      <span>{total(item.titles, 'unread')} unread</span>
      {#if mode === 'Drill-down'}<span class="chevron" aria-hidden="true">›</span>{/if}
    </button>
  {/each}
{/snippet}

{#snippet seriesRow(comic: Comic)}
  {@const compact = mode === 'Density' && density === 0}
  <button class={['ob-row', { compact }]} type="button"
    data-drill-id={mode === 'Drill-down' ? comic.id : undefined}
    aria-pressed={mode === 'Drill-down' ? undefined : selected.id === comic.id}
    onclick={() => select(comic)}>
    <span class="lab-comic-row">
      {#if !compact}{@render cover(comic)}{/if}
      <span>
        <strong>{comic.title}</strong>
        {#if !compact}<small>{comic.publisher} · {comic.issues} issues</small>{/if}
      </span>
    </span>
    <span>{comic.unread} unread</span>
    {#if mode === 'Drill-down'}<span class="chevron" aria-hidden="true">›</span>{/if}
  </button>
{/snippet}

<div class="experiment-options" role="group" aria-label="Zoom mode">
  {#each modes as option (option)}
    <Button variant="secondary" aria-pressed={mode === option}
      onclick={() => mode = option}>{option}</Button>
  {/each}
</div>

{#if mode === 'Original tabs'}
  <div class="experiment-options" role="group" aria-label="Zoom level">
    {#each levels as option (option)}
      <Button variant="secondary" aria-pressed={level === option} onclick={() => level = option}>{option}</Button>
    {/each}
  </div>
{/if}

{#snippet summary()}
  <span>Library total: {total(comics, 'issues')} issues · {total(comics, 'unread')} unread</span>
{/snippet}

<section class="experiment-panel">
  {#if mode === 'Drill-down'}
    <DrillDown label="Library breadcrumb" {path} {summary} onnavigate={index => depth = index}>
      <div class="drill">
        {#if depth === 0}
          {@render publisherRows()}
        {:else if depth === 1}
          {#each publisher.titles as comic (comic.id)}
            {@render seriesRow(comic)}
          {/each}
        {:else}
          <div class="lab-comic-row">
            {@render cover(selected)}
            <div>
              <strong>Missing issues: {selected.gaps}</strong>
              <small>{selected.year} · {selected.issues} owned · {selected.unread} unread</small>
            </div>
          </div>
          {@render issueList(selected)}
        {/if}
      </div>
    </DrillDown>
  {:else}
    <div class="experiment-row">
      <h3>Library</h3>
      {@render summary()}
    </div>
    <div class="experiment-row">
      <p class="experiment-note" role="status">{selected.publisher} / <strong>{selected.title}</strong> · {selected.unread} unread</p>
      {#if mode === 'Density'}
        <div class="experiment-options" role="group" aria-label="Series density">
          <Button variant="secondary" aria-label="Less detail" disabled={density === 0} onclick={() => changeDensity(density - 1)}>−</Button>
          <strong class="density-label" aria-live="polite">{densities[density]}</strong>
          <Button variant="secondary" aria-label="More detail" disabled={density === densities.length - 1} onclick={() => changeDensity(density + 1)}>+</Button>
        </div>
      {/if}
    </div>
  {/if}
  {#if mode === 'Density'}
    <div class="density-list" id="{id}-list" {@attach revealSelection}>
      {#each comics as comic (comic.id)}
        <div>
          {@render seriesRow(comic)}
          {#if density === 2}{@render issueList(comic)}{/if}
        </div>
      {/each}
    </div>
  {:else if mode === 'Original tabs'}
    {#if level === 'Publishers'}
      {@render publisherRows()}
    {:else if level === 'Series'}
      {#each comics as comic (comic.id)}
        {@render seriesRow(comic)}
      {/each}
    {:else}
      <div class="lab-comic-row">
        {@render cover(selected)}
        <div><h3>{selected.title}</h3><p class="experiment-note">{selected.publisher} · {selected.year}</p></div>
      </div>
      <div>
        <p>{selected.issues - selected.unread} of {selected.issues} collected issues read</p>
        <div class="progress" aria-hidden="true">
          {#each Array(selected.issues) as _, i (i)}
            <span class={{ read: i < selected.issues - selected.unread }}></span>
          {/each}
        </div>
        <p>Missing issues: {selected.gaps}</p>
      </div>
      <p class="experiment-note">{group.length} series from {selected.publisher} · {total(group, 'unread')} unread across this publisher</p>
    {/if}
  {/if}
</section>

<style>
  .drill, .density-list { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; align-content: start; }
  .drill { min-height: 16rem; }
  .drill .ob-row { min-height: 76px; display: grid; grid-template-columns: minmax(0, 1fr) auto auto; }
  .drill .ob-row:focus { border-color: var(--ob-focus); }
  .chevron { font-size: 24px; line-height: 1; }
  .density-label { min-width: 5rem; text-align: center; }
  [aria-label="Series density"] :global(.ob-button) { min-width: 44px; font-size: 18px; }
  .density-list { position: relative; max-height: clamp(16rem, 50dvh, 32rem); overflow-y: auto; padding: 5px; margin: -5px; }
  .density-list .issues { margin-block: 8px; }
  .issues { display: grid; grid-template-columns: repeat(auto-fit, minmax(4.5rem, 1fr)); gap: 6px; list-style: none; padding: 0; margin: 0; }
  .issues li { padding: 6px 2px; border: 1px solid var(--ob-line); border-radius: 6px; text-align: center; font-size: 13px; }
  .issues strong { display: block; font-size: 15px; }
  .issues [data-state="Unread"] { background: color-mix(in srgb, var(--ob-accent) 18%, var(--ob-surface)); }
  .issues [data-state="Missing"] { border: 2px dashed var(--ob-danger); padding: 5px 1px; font-weight: 600; }
  .ob-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: space-between; align-items: center; text-align: left; }
  .ob-row.compact { min-height: 44px; }
  .ob-row[aria-pressed=true] { border-color: var(--ob-focus); background: color-mix(in srgb, var(--ob-accent) 20%, var(--ob-surface)); }
  @media (max-width: 480px) {
    .drill .ob-row { grid-template-columns: minmax(0, 1fr) auto; gap: 4px; }
    .drill .chevron { grid-column: 2; grid-row: 1 / span 2; }
    .drill .lab-comic-row + span { padding-inline-start: 51px; }
  }
  small { display: block; font-size: 13px; color: var(--ob-muted); }
  .progress { display: flex; gap: 4px; margin-block: 12px; }
  .progress span { flex: 1; height: 20px; border: 1px solid var(--ob-line); border-radius: 3px; }
  .progress .read { background: var(--ob-focus); border-color: var(--ob-focus); }
</style>
