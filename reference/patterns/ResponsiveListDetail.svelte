<script lang="ts">
  import { Button, SelectableRow } from '@chrisjobando/obando-ui/svelte';
  import { tick } from 'svelte';

  let { choice }: { choice: string } = $props();
  const instanceId = $props.id();
  const records = [
    {
      id: 'field-notes',
      title: 'Field notes from the northern coast',
      subtitle: 'Research · Updated October 12',
      summary: 'A collection of observations from a week spent walking the shoreline, mapping tide pools, and speaking with the people who live and work beside the water.',
      details: [
        'The coast changes its shape with every tide. We started each morning at the harbor and followed the exposed rock shelves north, noting where freshwater met the sea.',
        'Local residents described how the winter storms have shifted familiar paths. Their stories helped us understand the landscape as something lived in, not only measured.',
        'The notes include route descriptions, interview themes, and questions for a return visit. Several place names are preserved as they were shared with us.'
      ]
    },
    {
      id: 'community-garden',
      title: 'Community garden planting plan',
      subtitle: 'Planning · Updated September 28',
      summary: 'A practical plan for turning the shared courtyard into a productive garden, with room for seasonal vegetables, pollinator-friendly flowers, and neighborhood gatherings.',
      details: [
        'The west beds receive the most afternoon sun, so they are reserved for tomatoes, peppers, and climbing beans. Leafy greens will do better in the lighter shade near the fence.',
        'A shared tool shelf and water schedule make the space easier to care for. Each bed has a simple sign with the planting date and the name of the volunteer who is tending it.',
        'The plan leaves a wide path through the center so everyone can reach the beds comfortably, including neighbors using mobility aids.'
      ]
    },
    {
      id: 'archive-migration',
      title: 'Archive migration: decisions and open questions',
      subtitle: 'Project brief · Updated August 19',
      summary: 'A record of the choices behind the archive migration, including what has moved, which material needs review, and where the team still needs input.',
      details: [
        'The first migration pass prioritizes records with clear ownership and complete metadata. Original files remain available until the new archive has passed the content checks.',
        'A small set of scanned documents has inconsistent dates and needs a human review before it can be grouped reliably. Those records are marked for follow-up rather than guessed at.',
        'The next checkpoint is a review with the people who use the archive day to day. Their feedback will guide the final labels and the long-term preservation plan.'
      ]
    }
  ];

  let selectedId = $state<string | null>(null);
  let narrow = $state(false);
  let narrowView = $state<'list' | 'detail'>('list');

  const selectedRecord = $derived(records.find(record => record.id === selectedId) ?? null);

  function recordButtonId(recordId: string) {
    return `${instanceId}-record-${recordId}`;
  }

  function focusSelectedRecord() {
    if (!selectedId) return;
    document.getElementById(recordButtonId(selectedId))?.focus();
  }

  function focusDetailHeading() {
    document.getElementById(`${instanceId}-detail-heading`)?.focus();
  }

  async function selectRecord(recordId: string) {
    if (selectedId === recordId) {
      if (narrow) {
        if (narrowView === 'list') {
          narrowView = 'detail';
          await tick();
          if (narrow && narrowView === 'detail') focusDetailHeading();
        }
        return;
      }

      selectedId = null;
      await tick();
      document.getElementById(recordButtonId(recordId))?.focus();
      return;
    }

    selectedId = recordId;
    if (!narrow) return;

    narrowView = 'detail';
    await tick();
    if (narrow && narrowView === 'detail') focusDetailHeading();
  }

  async function returnToList() {
    narrowView = 'list';
    await tick();
    focusSelectedRecord();
  }

  function handleContainerWidth(width: number) {
    const nextIsNarrow = width < 640;
    if (nextIsNarrow === narrow) return;

    const backWasFocused = document.activeElement?.id === `${instanceId}-back`;
    narrow = nextIsNarrow;
    if (nextIsNarrow && selectedId) {
      narrowView = 'detail';
      const listPanel = document.getElementById(`${instanceId}-list-panel`);
      if (listPanel?.contains(document.activeElement)) {
        void tick().then(() => {
          if (narrow && narrowView === 'detail') focusDetailHeading();
        });
      }
    } else {
      narrowView = 'list';
      if (!nextIsNarrow && backWasFocused) {
        void tick().then(() => {
          if (!narrow) focusSelectedRecord();
        });
      }
    }
  }

  function handleListKeydown(event: KeyboardEvent, index: number) {
    let nextIndex: number | undefined;
    if (event.key === 'ArrowDown') nextIndex = (index + 1) % records.length;
    if (event.key === 'ArrowUp') nextIndex = (index - 1 + records.length) % records.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = records.length - 1;
    if (nextIndex === undefined) return;

    event.preventDefault();
    document.getElementById(recordButtonId(records[nextIndex].id))?.focus();
  }

  function handleWindowKeydown(event: KeyboardEvent) {
    const detailPanel = document.getElementById(`${instanceId}-detail-panel`);
    if (!event.defaultPrevented && event.key === 'Escape' && narrow && narrowView === 'detail' &&
      detailPanel?.contains(document.activeElement)) {
      event.preventDefault();
      void returnToList();
    }
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<div class="responsive-list-detail ob-stack" bind:clientWidth={null, handleContainerWidth}>
  <div class={['workspace ob-surface', { narrow, 'show-list': narrowView === 'list', 'show-detail': narrowView === 'detail' }]}>
    <section
      id={`${instanceId}-list-panel`}
      class="list-panel"
      aria-labelledby={`${instanceId}-list-heading`}
      aria-hidden={narrow && narrowView === 'detail'}
      inert={narrow && narrowView === 'detail'}
    >
      <header class="panel-heading">
        <div>
          <p class="eyebrow">A small collection</p>
          <h2 id={`${instanceId}-list-heading`}>Project notes</h2>
        </div>
        <span class="count">{records.length} records</span>
      </header>
      <p class="list-help" id={`${instanceId}-list-help`}>
        Choose a record to read its details. Use the arrow keys to move through the list; press Enter or Space to open one.
      </p>
      <ul class="record-list" aria-describedby={`${instanceId}-list-help`}>
        {#each records as record, index (record.id)}
          <li>
            <SelectableRow
              id={recordButtonId(record.id)}
              class="record-button"
              aria-label={`${record.title}, ${record.subtitle}`}
              selected={selectedId === record.id}
              onclick={() => selectRecord(record.id)}
              onkeydown={event => handleListKeydown(event, index)}
            >
              <span class="record-copy">
                <span class="record-title">{record.title}</span>
                <span class="record-subtitle">{record.subtitle}</span>
              </span>
            </SelectableRow>
          </li>
        {/each}
      </ul>
    </section>

    <section
      id={`${instanceId}-detail-panel`}
      class="detail-panel"
      aria-labelledby={`${instanceId}-detail-heading`}
      aria-hidden={narrow && narrowView === 'list'}
      inert={narrow && narrowView === 'list'}
    >
      {#if narrow}
        <div class="back-row">
          <Button id={`${instanceId}-back`} class="back-button" type="button" variant="secondary" onclick={returnToList}>
            ← Back to list
          </Button>
        </div>
      {/if}

      {#if selectedRecord}
        <article class="detail-content" aria-labelledby={`${instanceId}-detail-heading`}>
          <p class="eyebrow">{selectedRecord.subtitle}</p>
          <h2 id={`${instanceId}-detail-heading`} tabindex="-1">{selectedRecord.title}</h2>
          <p class="summary">{selectedRecord.summary}</p>
          {#if choice === 'full'}
            <div class="detail-copy">
              {#each selectedRecord.details as paragraph, index (`${selectedRecord.id}-${index}`)}
                <p>{paragraph}</p>
              {/each}
            </div>
          {/if}
        </article>
      {:else}
        <div class="empty-detail">
          <span class="empty-mark" aria-hidden="true">↗</span>
          <h2 id={`${instanceId}-detail-heading`}>Choose a record</h2>
          <p>Select an item from the list to see its full details here.</p>
        </div>
      {/if}
    </section>
  </div>
</div>

<style>
  .responsive-list-detail {
    container-type: inline-size;
    width: 100%;
  }

  .workspace {
    display: grid;
    grid-template-columns: minmax(14rem, 0.82fr) minmax(0, 1.18fr);
    min-height: 25rem;
    overflow: hidden;
    padding: 0;
  }

  .list-panel,
  .detail-panel {
    min-width: 0;
    padding: var(--ob-space-4);
  }

  .list-panel {
    border-inline-end: 1px solid var(--ob-surface-line);
  }

  .panel-heading,
  :global(.record-button),
  .back-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--ob-space-3);
  }

  .panel-heading {
    margin-block-end: var(--ob-space-2);
  }

  .eyebrow {
    margin: 0 0 var(--ob-space-1);
    color: var(--ob-muted);
    font-size: 0.75rem;
    font-weight: 650;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    overflow-wrap: anywhere;
  }

  h2 {
    margin: 0;
    font: 650 1.25rem/1.3 var(--ob-heading);
    overflow-wrap: anywhere;
  }

  .count {
    flex: none;
    color: var(--ob-muted);
    font-size: 0.8rem;
  }

  .list-help {
    margin: 0 0 var(--ob-space-3);
    color: var(--ob-muted);
    font-size: 0.875rem;
    line-height: 1.5;
    text-wrap: pretty;
  }

  .record-list {
    display: grid;
    gap: var(--ob-space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  :global(.record-button) {
    width: 100%;
    min-height: 3.75rem;
    padding: var(--ob-space-3);
    border: 1px solid var(--ob-surface-line);
    border-inline-start: 0.25rem solid transparent;
    border-radius: 0.55rem;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
    overflow-wrap: anywhere;
  }

  :global(.record-button:hover) {
    background: color-mix(in srgb, currentColor 5%, transparent);
  }

  :global(.record-button[aria-pressed='true']) {
    border-inline-start-color: currentColor;
    background: color-mix(in srgb, currentColor 8%, transparent);
  }

  :global(.record-button:focus-visible) {
    outline: 2px solid var(--ob-focus);
    outline-offset: 3px;
  }

  .record-copy {
    display: grid;
    min-width: 0;
    gap: var(--ob-space-1);
  }

  .record-title,
  .record-subtitle {
    max-width: 100%;
    overflow-wrap: anywhere;
  }

  .record-title {
    font-weight: 650;
    line-height: 1.35;
  }

  .record-subtitle {
    color: var(--ob-muted);
    font-size: 0.8rem;
    line-height: 1.4;
  }

  .detail-panel {
    position: relative;
    max-block-size: 34rem;
    overflow: auto;
    overscroll-behavior: contain;
    scrollbar-gutter: stable;
  }

  .back-row {
    justify-content: flex-start;
    margin-block-end: var(--ob-space-4);
  }

  .detail-content h2 {
    max-width: 38ch;
    font-size: clamp(1.35rem, 3cqi, 1.8rem);
  }

  .summary {
    margin: var(--ob-space-3) 0;
    font-size: 1.05rem;
    font-weight: 550;
    line-height: 1.6;
    text-wrap: pretty;
    overflow-wrap: anywhere;
  }

  .detail-copy {
    max-width: 68ch;
    line-height: 1.7;
    overflow-wrap: anywhere;
  }

  .detail-copy p {
    margin: 0 0 var(--ob-space-3);
    text-wrap: pretty;
  }

  .empty-detail {
    display: grid;
    min-height: 20rem;
    align-content: center;
    justify-items: start;
    padding: var(--ob-space-4);
  }

  .empty-detail p {
    max-width: 38ch;
    margin-block: var(--ob-space-2) 0;
    color: var(--ob-muted);
    line-height: 1.6;
    text-wrap: pretty;
  }

  .empty-mark {
    display: grid;
    width: 2.5rem;
    aspect-ratio: 1;
    place-items: center;
    margin-block-end: var(--ob-space-3);
    border: 1px solid var(--ob-surface-line);
    border-radius: 50%;
    color: var(--ob-muted);
    font-size: 1.25rem;
  }

  .workspace.narrow {
    grid-template-columns: minmax(0, 1fr);
    min-height: 20rem;
  }

  .workspace.narrow .list-panel,
  .workspace.narrow .detail-panel {
    border: 0;
  }

  .workspace.narrow .detail-panel {
    max-block-size: min(70vh, 38rem);
  }

  .workspace.narrow.show-list .detail-panel,
  .workspace.narrow.show-detail .list-panel {
    display: none;
  }

  @media (prefers-reduced-motion: no-preference) {
    :global(.record-button) {
      transition: background-color 120ms ease, border-color 120ms ease;
    }
  }
</style>
