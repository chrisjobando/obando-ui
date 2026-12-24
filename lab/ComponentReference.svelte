<script lang="ts">
  import { onDestroy, type Snippet } from 'svelte';
  import {
    ActionMenu, Button, Checkbox, Dialog, Drawer, FeedbackCaption, Notice, RadioGroup,
    Select, SelectableRow, Switch, Textarea, TextField
  } from '../src/lib/index';
  import { refinedHybrid } from '../src/lib/refined';
  import { initialComics, type Theme } from './model';
  import { selectionMotion } from './motion';

  let { theme }: { theme: Theme } = $props();
  const uid = $props.id();
  const categories = [
    { label: 'Actions', content: actions },
    { label: 'Forms', content: forms },
    { label: 'Feedback', content: feedback }
  ];
  const [orbit, paper, signal] = initialComics;
  const series = initialComics.map(comic => ({
    label: comic.title, value: comic.id, disabled: !comic.unread
  }));
  type FieldFocus = 'press' | 'sweep' | 'tint' | 'line';
  const fieldFocusOptions: { label: string; value: FieldFocus; hint: string }[] = [
    { label: 'Gentle press', value: 'press', hint: 'The edge settles inward without moving the text.' },
    { label: 'Accent sweep', value: 'sweep', hint: 'An accent sweeps along the bottom edge.' },
    { label: 'Soft tint', value: 'tint', hint: 'The field background takes on a subtle tint.' },
    { label: 'Inner line', value: 'line', hint: 'A thin line appears just inside the border.' }
  ];
  const selectionEffects = [
    { label: 'Shift', value: 'shift' },
    { label: 'Fade', value: 'fade' },
    { label: 'Off', value: 'off' }
  ];
  const paces = [
    { label: 'Daily', value: 'daily' },
    { label: 'Weekly', value: 'weekly' },
    { label: 'Monthly', value: 'monthly', disabled: true }
  ];
  const entrances = [
    { label: 'Subtle lift', value: 'lift' },
    { label: 'Gentle scale', value: 'scale' },
    { label: 'Backdrop only', value: 'backdrop' },
    { label: 'Original fade', value: 'fade' }
  ];

  function examples() {
    return {
      bookmarked: false, pinned: false, busy: false, shelf: 'Reading',
      selected: orbit.id, title: orbit.title, note: `Find issue ${orbit.gaps}.`,
      fieldFocus: 'press' as FieldFocus,
      series: paper.id, selectionEffect: 'shift', pace: '', covers: true, notes: false, locked: false,
      entrance: 'lift', dialog: false, drawer: false, read: false
    };
  }

  let active = $state(0);
  let demo = $state(examples());
  let savedTimer = $state<number>();
  const bookmarkPhase = $derived(demo.busy ? 'sending' : savedTimer !== undefined ? 'sent' : 'idle');
  const bookmarkLabel = $derived({
    idle: demo.bookmarked ? 'Remove bookmark' : 'Add bookmark',
    sending: 'Saving…',
    sent: 'Saved'
  }[bookmarkPhase]);
  const preview = $derived(initialComics.find(comic => comic.id === demo.selected));

  function clearSaved() {
    if (savedTimer === undefined) return;
    window.clearTimeout(savedTimer);
    savedTimer = undefined;
  }
  onDestroy(clearSaved);

  function simulateBusy(busy: boolean) {
    clearSaved();
    if (!busy) savedTimer = window.setTimeout(() => savedTimer = undefined, 1400);
  }

  function toggleBookmark() {
    clearSaved();
    demo.bookmarked = !demo.bookmarked;
  }

  function resetExamples() {
    clearSaved();
    demo = examples();
  }

  function navigate(event: KeyboardEvent) {
    const last = categories.length - 1;
    switch (event.key) {
      case 'ArrowLeft': active = active === 0 ? last : active - 1; break;
      case 'ArrowRight': active = active === last ? 0 : active + 1; break;
      case 'Home': active = 0; break;
      case 'End': active = last; break;
      default: return;
    }
    event.preventDefault();
    document.getElementById(`${uid}-tab-${active}`)?.focus();
  }
</script>

<main class="studio">
  <header class="studio-toolbar">
    <div>
      <h2>Component reference</h2>
      <p>Refined Hybrid · Try 12 controls and see FeedbackCaption in the bookmark button.</p>
    </div>
    <Button variant="secondary" onclick={resetExamples}>Reset examples</Button>
  </header>

  <div class="ob-refined ob-honeycomb" data-theme={theme} data-entrance={demo.entrance} use:refinedHybrid>
    <div role="tablist" class="ob-tabs" aria-label="Component categories"
      style:--ob-tab-count={categories.length} style:--ob-active-tab={active}>
      {#each categories as { label }, i (label)}
        <button type="button" role="tab" id="{uid}-tab-{i}" aria-controls="{uid}-panel-{i}"
          aria-selected={active === i} tabindex={active === i ? 0 : -1}
          onclick={() => active = i} onkeydown={navigate}>
          {label}
          <span aria-hidden="true" style:--ob-tab-index={i}>{label}</span>
        </button>
      {/each}
    </div>
    {#each categories as { label, content }, i (label)}
      <div role="tabpanel" id="{uid}-panel-{i}" aria-labelledby="{uid}-tab-{i}" hidden={active !== i}>
        {@render content()}
      </div>
    {/each}
  </div>
</main>

{#snippet sample(name: string, states: string, children: Snippet)}
  <section class="ob-surface ob-stack" aria-label={name}>
    <header class="sample-heading">
      <h3>{name}</h3>
      <small>{states}</small>
    </header>
    {@render children()}
  </section>
{/snippet}

{#snippet actions()}
  <div class="gallery">
    <div class="ob-stack">
      {@render sample('Button', 'Primary · secondary · disabled · busy', buttons)}
      {@render sample('ActionMenu', 'Expand · move · dismiss', menu)}
    </div>
    {@render sample('SelectableRow', 'Selected · available · disabled', rows)}
  </div>
{/snippet}

{#snippet buttons()}
  <div class="ob-cluster">
    <Button class="feedback-submit reference-bookmark" busy={demo.busy} onclick={toggleBookmark}
      data-phase={bookmarkPhase} data-effect="spinner">
      <FeedbackCaption phase={bookmarkPhase} label={bookmarkLabel} />
    </Button>
    <Button variant="secondary" aria-pressed={demo.pinned} onclick={() => demo.pinned = !demo.pinned}>
      Pin series
    </Button>
    <Button disabled>Export</Button>
  </div>
  <div class="ob-cluster">
    <Checkbox label="Simulate busy" bind:checked={demo.busy}
      onchange={event => simulateBusy(event.currentTarget.checked)} />
    <small role="status">{demo.pinned ? 'Pinned' : 'Not pinned'}</small>
  </div>
{/snippet}

{#snippet menu()}
  <p>{paper.title}</p>
  <div class="ob-cluster">
    <ActionMenu label="Move to shelf" actions={[
      { label: 'Reading', disabled: demo.shelf === 'Reading', run: () => demo.shelf = 'Reading' },
      { label: 'Up next', disabled: demo.shelf === 'Up next', run: () => demo.shelf = 'Up next' },
      { label: 'Archive', disabled: demo.shelf === 'Archive', run: () => demo.shelf = 'Archive' }
    ]} />
    <small role="status">Shelf: {demo.shelf}</small>
  </div>
{/snippet}

{#snippet rows()}
  {#each initialComics as comic (comic.id)}
    <SelectableRow selected={demo.selected === comic.id} disabled={!comic.unread}
      onclick={() => demo.selected = demo.selected === comic.id ? '' : comic.id}>
      <span class="series">
        <span class="ob-cover" aria-hidden="true">{comic.initials}</span>
        <span>{comic.title}<small>{comic.unread ? `${comic.unread} unread` : 'Finished'}</small></span>
      </span>
    </SelectableRow>
  {/each}
  <div role="status">
    {#key demo.selected}
      <small class="ob-reveal">
        {#if preview}
          {preview.publisher} · {preview.year} · {preview.issues} issues
        {:else}
          Select a series to preview its details.
        {/if}
      </small>
    {/key}
  </div>
{/snippet}

{#snippet forms()}
  <div class="field-study-tools">
    <RadioGroup name="{uid}-field-focus" label="Field focus" options={fieldFocusOptions}
      bind:value={demo.fieldFocus} />
    <p>{fieldFocusOptions.find(option => option.value === demo.fieldFocus)?.hint}</p>
  </div>
  <div class="gallery fields" data-field-focus={demo.fieldFocus}>
    {@render sample('TextField', 'Clear to show an error', titleField)}
    {@render sample('Textarea', 'Hint · invalid', noteField)}
    {@render sample('Select', 'Selected · disabled option', seriesField)}
    {@render sample('Checkbox', 'Mixed · checked · unchecked', extras)}
    {@render sample('RadioGroup', 'Required · invalid · disabled', paceField)}
    {@render sample('Switch', 'Off · on · disabled', locks)}
  </div>
{/snippet}

{#snippet titleField()}
  <TextField label="Series title" bind:value={demo.title} required disabled={demo.locked}
    error={!demo.title.trim() ? 'Enter a series title.' : undefined} />
{/snippet}

{#snippet noteField()}
  <Textarea label="Reading note" bind:value={demo.note} rows={2} required disabled={demo.locked}
    hint="Leave a reminder for next time." error={!demo.note.trim() ? 'Enter a note.' : undefined} />
{/snippet}

{#snippet seriesField()}
  <Select label="Read next" options={series} bind:value={demo.series} disabled={demo.locked}
    {@attach selectionMotion} data-selection-effect={demo.selectionEffect} />
  <RadioGroup name="{uid}-selection-effect" label="Value transition" options={selectionEffects}
    bind:value={demo.selectionEffect} />
{/snippet}

{#snippet extras()}
  <div class="choices">
    <Checkbox label="Include all extras" checked={demo.covers && demo.notes}
      indeterminate={demo.covers !== demo.notes}
      onchange={event => demo.covers = demo.notes = event.currentTarget.checked} />
    <div class="ob-cluster">
      <Checkbox label="Covers" bind:checked={demo.covers} />
      <Checkbox label="Notes" bind:checked={demo.notes} />
      <Checkbox label="Scans" disabled />
    </div>
  </div>
{/snippet}

{#snippet paceField()}
  <RadioGroup name="{uid}-pace" label="Reading pace" options={paces} bind:value={demo.pace}
    required error={!demo.pace ? 'Choose a reading pace.' : undefined} />
{/snippet}

{#snippet locks()}
  <div class="choices">
    <Switch label="Lock title, note and series" bind:checked={demo.locked} />
    <Switch label="Sync across devices" disabled />
  </div>
{/snippet}

{#snippet feedback()}
  <div class="gallery">
    <div class="ob-stack">
      {@render sample('Dialog', 'Confirm · cancel', confirmation)}
      {@render sample('Drawer', 'Side panel · Escape to close', details)}
    </div>
    {@render sample('Notice', 'Status · alert', notices)}
  </div>
{/snippet}

{#snippet confirmation()}
  <p role="status">{orbit.title} · {demo.read ? 0 : orbit.unread} unread</p>
  <Select label="Dialog entrance" options={entrances} bind:value={demo.entrance} {@attach selectionMotion} />
  <div><Button onclick={() => demo.dialog = true}>Open dialog</Button></div>
  <Dialog title="Update reading progress" bind:open={demo.dialog}>
    <div class="ob-stack">
      <p>{demo.read ? 'Restore unread issues for' : 'Mark all issues as read in'} {orbit.title}?</p>
      <div class="ob-cluster">
        <Button onclick={() => { demo.read = !demo.read; demo.dialog = false; }}>
          {demo.read ? 'Restore unread' : 'Mark all read'}
        </Button>
        <Button variant="secondary" onclick={() => demo.dialog = false}>Cancel</Button>
      </div>
    </div>
  </Dialog>
{/snippet}

{#snippet details()}
  <p>{paper.title} · {paper.issues} issues</p>
  <div><Button onclick={() => demo.drawer = true}>Open drawer</Button></div>
  <Drawer title="Series details" bind:open={demo.drawer}>
    <div class="ob-stack">
      <h3>{paper.title}</h3>
      <p>{paper.publisher} · {paper.year}</p>
      <p>{paper.unread} of {paper.issues} issues unread</p>
      <p>Shelf: {demo.shelf}</p>
    </div>
  </Drawer>
{/snippet}

{#snippet notices()}
  <Notice kind="info"><strong>Info</strong> · {paper.title} has {paper.issues} issues.</Notice>
  <Notice kind="loading"><strong>Loading</strong> · Checking for new issues…</Notice>
  <Notice kind="empty"><strong>Empty</strong> · No unread issues in {signal.title}.</Notice>
  <Notice kind="success"><strong>Success</strong> · Reading progress saved.</Notice>
  <Notice kind="error"><strong>Error</strong> · Issue {orbit.gaps} of {orbit.title} is missing.</Notice>
{/snippet}

<style>
  .studio .studio-toolbar, .ob-refined {
    max-width: 70rem;
    margin-inline: auto;
  }

  .ob-refined {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--ob-space-4);
    padding: clamp(8px, 1.6vw, 24px);
    border-radius: 18px;
  }

  .gallery {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
    gap: var(--ob-space-4);
  }

  .fields {
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
  }

  .gallery > .ob-stack:not(.ob-surface) { gap: var(--ob-space-4); }
  section.ob-surface { align-content: start; padding: clamp(14px, 1.6vw, 22px); }
  section:focus-within { z-index: 1; }
  .sample-heading { margin-bottom: var(--ob-space-1); }
  .sample-heading h3 { font-size: 1.25rem; }
  small { color: var(--ob-muted); font-size: .8125rem; font-weight: 400; }
  .choices { display: grid; justify-items: start; }
  .choices .ob-cluster { row-gap: 0; }
  .series { display: flex; align-items: center; gap: var(--ob-gap); }
  .series small, .ob-reveal { display: block; }
  .ob-refined .series small { font-size: .8125rem; }
  .ob-cover {
    display: grid;
    place-items: center;
    flex: none;
    width: 2rem;
    aspect-ratio: 3 / 4;
    border-radius: 2px 5px 5px 2px;
    background: var(--ob-accent);
    color: var(--ob-on-accent);
    font: 650 .875rem var(--ob-heading);
  }
</style>
