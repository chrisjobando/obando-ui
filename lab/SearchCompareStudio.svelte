<script lang="ts">
  import { tick } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import Button from '../src/lib/Button.svelte';
  import Combobox from '../src/lib/Combobox.svelte';
  import ComparisonTable from '../src/lib/ComparisonTable.svelte';
  import FilterBar from '../src/lib/FilterBar.svelte';
  import Meter from '../src/lib/Meter.svelte';
  import Notice from '../src/lib/Notice.svelte';
  import Pagination from '../src/lib/Pagination.svelte';
  import RadioGroup from '../src/lib/RadioGroup.svelte';
  import SearchField from '../src/lib/SearchField.svelte';
  import Select from '../src/lib/Select.svelte';
  import SelectableRow from '../src/lib/SelectableRow.svelte';
  import Slider from '../src/lib/Slider.svelte';
  import Switch from '../src/lib/Switch.svelte';
  import { refinedHybrid, selectionMotion } from '../src/lib/refined';
  import type { Theme } from './model';
  import { comics, publishers, type Comic } from './zoom';

  let { theme }: { theme: Theme } = $props();
  const uid = $props.id();
  const choices = (...labels: string[]) => labels.map(label => ({ label, value: label }));
  const allFilters = [
    { label: 'Unread', matches: (comic: Comic) => comic.unread > 0 },
    { label: 'Has gaps', matches: (comic: Comic) => comic.gaps !== 'None' },
    { label: '2026', matches: (comic: Comic) => comic.year === '2026' },
    ...publishers.map(({ name }) => ({ label: name, matches: (comic: Comic) => comic.publisher === name })),
    { label: '2025', matches: (comic: Comic) => comic.year === '2025' },
    { label: '2024', matches: (comic: Comic) => comic.year === '2024' },
    { label: '8+ owned', matches: (comic: Comic) => comic.issues >= 8 },
    { label: 'All read', matches: (comic: Comic) => comic.unread === 0 },
    { label: 'In progress', matches: (comic: Comic) => comic.unread > 0 && comic.unread < comic.issues },
    { label: 'No gaps', matches: (comic: Comic) => comic.gaps === 'None' }
  ];
  const limits = [
    { value: 'none', label: 'No limit' },
    ...allFilters.map((_, i) => ({ value: String(i + 1), label: i ? `${i + 1} chips` : '1 chip' }))
  ];
  const defaults = { filterCount: 3, filters: 'Chips', limit: '3', fit: true, options: 'Details', table: 'Columns' };
  const initial = comics.filter(comic => comic.id === 'orbit' || comic.id === 'signal');
  const progress = (comic: Comic) => Math.round(100 * (comic.issues - comic.unread) / comic.issues);
  const fields = [
    { label: 'Publisher', value: (comic: Comic) => comic.publisher },
    { label: 'Year', value: (comic: Comic) => comic.year },
    { label: 'Owned', value: (comic: Comic) => comic.issues },
    { label: 'Unread', value: (comic: Comic) => comic.unread },
    { label: 'Missing', value: (comic: Comic) => comic.gaps },
    { label: 'Progress', value: progress, cell: readingProgress }
  ];
  const pageSize = 5;
  const still = new MediaQuery('(prefers-reduced-motion: reduce), (forced-colors: active)');
  let momentum = $state(true);
  let layout = $state({ ...defaults });
  let query = $state('');
  let applied = $state<string[]>([]);
  let page = $state(1);
  let selected = $state.raw(initial);
  let differences = $state(false);
  let announcement = $state('');
  let revision = $state(0);
  let comparison: HTMLElement;

  const filters = $derived(allFilters.slice(0, layout.filterCount));
  const filterOptions = $derived(filters.map(({ label }) => ({ label, value: label })));
  const menuOnly = $derived(layout.filters === 'Menu');
  const term = $derived(query.trim().toLowerCase());
  const results = $derived(comics.filter(comic =>
    `${comic.title} ${comic.publisher}`.toLowerCase().includes(term) &&
    filters.every(filter => !applied.includes(filter.label) || filter.matches(comic))
  ));
  const visible = $derived(results.slice((page - 1) * pageSize, page * pageSize));
  const suggestions = $derived(comics.filter(comic => !selected.includes(comic)).map(comic => ({
    value: comic.id,
    label: comic.title,
    keywords: comic.publisher,
    detail: layout.options === 'Details' ? seriesDetail(comic) : undefined
  })));
  const onlyDifferences = $derived(differences && selected.length > 1);

  function search(value: string) {
    query = value;
    page = 1;
  }

  function clearSearch() {
    search('');
    document.getElementById(`${uid}-search`)?.focus();
  }

  function changeFilters(next: string[]) {
    applied = next;
    page = 1;
  }

  function changeFilterCount(count: number) {
    layout.filterCount = count;
    const remaining = applied.filter(label => filters.some(filter => filter.label === label));
    if (remaining.length !== applied.length) changeFilters(remaining);
  }

  function seriesDetail(comic: Comic) {
    // Searching for "Field" shows both kinds of suggestion in the same list.
    if (comic.id === 'ferry') return;
    return `${comic.publisher} · ${comic.year}`;
  }

  function toggleSeries(comic: Comic) {
    const remove = selected.includes(comic);
    selected = remove ? selected.filter(item => item !== comic) : [...selected, comic];
    announcement = `${comic.title} ${remove ? 'removed from' : 'added to'} comparison. ${selected.length} selected.`;
  }

  async function removeSeries(comic: Comic) {
    toggleSeries(comic);
    await tick();
    if (!selected.length) document.getElementById(`${uid}-picker`)?.focus();
  }

  function reset() {
    layout = { ...defaults };
    search('');
    applied = [];
    selected = initial;
    differences = false;
    announcement = 'Starting comparison restored.';
    revision++;
  }
</script>

{#snippet readingProgress(comic: Comic)}
  <Meter label="Read" value={progress(comic)} unit="%" />
{/snippet}

<main class="search-studio ob-refined ob-honeycomb" data-theme={theme} aria-label="Search and compare"
  data-ob-motion={momentum && !still.current ? 'on' : 'off'} use:refinedHybrid>
  <div class="workbench">
    <header class="studio-toolbar">
      <div>
        <h2>Search &amp; compare</h2>
        <p>Choose series to compare. Change layouts without losing your picks.</p>
      </div>
      <div class="lab-actions">
        <Switch label="Momentum" disabled={still.current}
          bind:checked={() => momentum && !still.current, value => momentum = value} />
        <Button variant="secondary" onclick={reset}>Reset samples</Button>
      </div>
    </header>

    <div class="layouts" role="group" aria-label="Component layouts">
      <Slider label="Filter count" min={3} max={allFilters.length} step={1}
        bind:value={() => layout.filterCount, changeFilterCount} />
      <RadioGroup label="FilterBar" name="{uid}-filters" segmented
        options={choices('Chips', 'Menu')} bind:value={layout.filters} />
      <Select label="Collapse after" options={limits} bind:value={layout.limit} disabled={menuOnly} {@attach selectionMotion} />
      <Switch label="Fit one row" bind:checked={layout.fit} disabled={menuOnly} />
      <RadioGroup label="Combobox" name="{uid}-options" segmented
        options={choices('Titles', 'Details')} bind:value={layout.options} />
      <RadioGroup label="ComparisonTable" name="{uid}-table" segmented
        options={choices('Columns', 'Rows')} bind:value={layout.table} />
    </div>

    <div class="samples">
      <section class="library ob-surface" aria-labelledby="{uid}-library">
        <header>
          <h3 id="{uid}-library">Series library</h3>
          <Button class="jump" variant="secondary" onclick={() => comparison.focus()}>Compare ({selected.length}) ↓</Button>
        </header>
        <SearchField id="{uid}-search" label="Search series" placeholder="Title or publisher"
          bind:value={() => query, search} count={results.length} total={comics.length} resultLabel="series" />

        <FilterBar label="Series filters" options={filterOptions} bind:selected={() => applied, changeFilters}
          mode={menuOnly ? 'menu' : 'chips'} fitOneRow={layout.fit}
          collapseAfter={layout.limit === 'none' ? null : Number(layout.limit)} />

        <div class="results" role="group" aria-label="Choose series to compare">
          {#each visible as comic (comic.id)}
            <SelectableRow selected={selected.includes(comic)} onclick={() => toggleSeries(comic)}>
              <span class="lab-comic-row">
                <span class="lab-comic-cover" aria-hidden="true">{comic.initials}<small>{comic.year}</small></span>
                <span class="series-name">
                  <strong>{comic.title}</strong>
                  <span>{comic.publisher}</span>
                </span>
                <span class="unread">{comic.unread ? `${comic.unread} unread` : 'All read'}</span>
              </span>
            </SelectableRow>
          {:else}
            <Notice kind="empty">No series match this search and filter combination.</Notice>
            <Button variant="secondary" onclick={() => { applied = []; clearSearch(); }}>Show all series</Button>
          {/each}
        </div>
        {#if results.length > pageSize}
          <Pagination label="Library results" count={Math.ceil(results.length / pageSize)} bind:page />
        {/if}
      </section>

      <section class="comparison ob-surface" aria-labelledby="{uid}-comparison" tabindex="-1"
        {@attach node => { comparison = node; }}>
        <header>
          <h3 id="{uid}-comparison">Compare series</h3>
          <Switch label="Differences only" disabled={selected.length < 2}
            bind:checked={() => onlyDifferences, value => differences = value} />
        </header>
        {#key revision}
          <Combobox id="{uid}-picker" label="Add a series" placeholder="Title or publisher"
            optionsLabel="Series options" listLabel="Available series" options={suggestions}
            emptyMessage={suggestions.length ? 'No matching series.' : 'All series selected.'}
            onpick={option => toggleSeries(comics.find(comic => comic.id === option.value)!)} />
        {/key}
        <p class="lab-sr-only" role="status">{announcement}</p>
        {#if selected.length}
          <ComparisonTable label="Series comparison" items={selected} itemLabel={comic => comic.title} {fields}
            itemHeading="Series" orientation={layout.table === 'Rows' ? 'rows' : 'columns'}
            differencesOnly={onlyDifferences} onremove={removeSeries} />
        {:else}
          <Notice kind="empty">Choose a series from the library or type a title above to start comparing.</Notice>
        {/if}
      </section>
    </div>
  </div>
</main>

<style>
  main.search-studio { max-width: none; padding-block: var(--ob-section); }
  .workbench { max-width: 76rem; margin-inline: auto; }
  .studio-toolbar h2 { font-size: clamp(1.75rem, 3vw, 2.25rem); }
  .studio-toolbar p { font-size: .9375rem; }
  .layouts, .samples {
    display: grid;
    gap: var(--ob-section);
  }
  .layouts {
    grid-template-columns: repeat(6, minmax(0, 1fr));
    align-items: end;
    gap: var(--ob-gap);
    margin-block-end: var(--ob-section);
  }
  .layouts :global(.ob-segments) { display: grid; font-size: .875rem; }
  .layouts :global(.ob-segments > label), .layouts :global(.ob-segment-ink > span) {
    min-height: 44px;
    padding-inline: var(--ob-space-1);
  }
  .samples { grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); align-items: start; }
  section {
    --ob-section: clamp(14px, 2vw, 24px);
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--ob-space-4);
    min-width: 0;
  }
  section header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0 var(--ob-gap); min-height: 44px; }
  section h3 { font-size: 1.375rem; }
  .comparison:focus-visible { outline: 2px solid var(--ob-focus); outline-offset: 3px; }
  .library :global(.jump) { display: none; }
  .results { display: grid; gap: var(--ob-space-2); }
  .results :global(.ob-row) { padding: var(--ob-space-2) var(--ob-space-3); }
  .series-name { min-width: 0; }
  .series-name > span, .unread { font-size: .8125rem; font-weight: 450; color: var(--ob-muted); }
  .unread { margin-inline-start: auto; flex: none; font-variant-numeric: tabular-nums; }
  @media (max-width: 960px) {
    .samples { grid-template-columns: minmax(0, 1fr); }
    .library :global(.jump) { display: inline-flex; }
    .layouts { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--ob-gap); }
    .workbench { max-width: 42rem; }
  }
  @media (max-width: 480px) {
    .studio-toolbar { gap: var(--ob-space-1); }
    .layouts :global(.ob-segments) { font-size: .8125rem; }
    .layouts :global(legend), .layouts :global(.ob-slider-heading) { font-size: .8125rem; }
    .library :global(.jump) { padding-inline: var(--ob-space-1); }
    .lab-comic-row { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 0 var(--ob-space-2); }
    .lab-comic-cover { grid-row: span 2; width: 34px; height: 48px; font-size: 14px; }
    .unread { margin-inline-start: 0; }
  }
</style>
