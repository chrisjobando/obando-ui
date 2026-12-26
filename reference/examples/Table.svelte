<script lang="ts">
  import { List, RadioGroup, Table } from '@chrisjobando/obando-ui/svelte';

  const uid = $props.id();
  const label = 'Comic Desk library';
  const views = ['Table', 'List'].map(value => ({ label: value, value }));
  const comics = [
    { id: 'orbit', title: 'The Last Orbit', publisher: 'Northstar Press', issues: 12, unread: 4 },
    { id: 'paper', title: 'Paper City', publisher: 'Field Notes Comics', issues: 8, unread: 8 },
    { id: 'signal', title: 'Signal / Noise', publisher: 'Northstar Press', issues: 6, unread: 0 },
    { id: 'night', title: 'Night Orchard', publisher: 'Small Hours', issues: 5, unread: 2 }
  ];
  type Comic = typeof comics[number];
  const columns = [
    { key: 'title', label: 'Series', cell: series },
    { key: 'issues', label: 'Issues', numeric: true },
    { key: 'unread', label: 'Unread', numeric: true }
  ] as const;
  type Sort = { key: typeof columns[number]['key']; direction: 'ascending' | 'descending' };

  let view = $state('Table');
  let sort = $state<Sort>({ key: 'issues', direction: 'descending' });
  const descending = $derived(sort.direction === 'descending');
  const order = $derived(sort.key === 'title'
    ? (descending ? 'Z to A' : 'A to Z')
    : `${descending ? 'Most' : 'Fewest'} ${sort.key === 'unread' ? 'unread ' : ''}issues first`);
  const rows = $derived([...comics].sort((a, b) => {
    const { key } = sort;
    const difference = key === 'title' ? a.title.localeCompare(b.title) : a[key] - b[key];
    return descending ? -difference : difference;
  }));
  const list = $derived(rows.map(({ id, title, publisher, issues, unread }) => ({
    id, label: title, detail: publisher, meta: `${issues} issues · ${unread} unread`
  })));
</script>

{#snippet series(comic: Comic)}
  {comic.title}<small>{comic.publisher}</small>
{/snippet}

<div class="sample ob-stack">
  <RadioGroup label="Library view" name="{uid}-view" segmented options={views} bind:value={view} />

  <section class="ob-surface ob-stack" aria-labelledby={uid}>
    <header>
      <h4 id={uid}>{label}</h4>
      <p role="status">{rows.length} series<span class={{ 'sr-only': view === 'Table' }}> · {order}</span></p>
    </header>
    {#if view === 'Table'}
      <Table {label} items={rows} {columns} {sort} onsort={next => sort = next} />
    {:else}
      <List {label} items={list} embedded />
    {/if}
  </section>
</div>

<style>
  .sample, section { grid-template-columns: minmax(0, 1fr); gap: var(--ob-space-4); }
  .sample :global(.ob-radios) { width: min(100%, 12rem); }
  .sample :global(.ob-segments) { display: grid; }
  .sample :global(.ob-segments > label), .sample :global(.ob-segment-ink > span) {
    min-height: 44px;
    padding-inline: var(--ob-space-1);
  }
  section {
    --ob-section: clamp(var(--ob-space-4), 3vw, var(--ob-space-6));
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
  }
  header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--ob-space-1) var(--ob-gap); }
  h4 { margin: 0; font: 600 1.25rem/1.25 var(--ob-heading); letter-spacing: -.025em; }
  p, small { margin: 0; color: var(--ob-muted); font: 400 .875rem/1.4 var(--ob-body); }
  small { display: block; margin-block-start: var(--ob-space-1); }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
