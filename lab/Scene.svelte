<script lang="ts">
  import { tick } from 'svelte';
  import './scene.css';
  import Button from '../src/lib/Button.svelte';
  import TextField from '../src/lib/TextField.svelte';
  import Textarea from '../src/lib/Textarea.svelte';
  import Checkbox from '../src/lib/Checkbox.svelte';
  import RadioGroup from '../src/lib/RadioGroup.svelte';
  import Switch from '../src/lib/Switch.svelte';
  import Select from '../src/lib/Select.svelte';
  import SelectableRow from '../src/lib/SelectableRow.svelte';
  import ActionMenu from '../src/lib/ActionMenu.svelte';
  import Notice from '../src/lib/Notice.svelte';
  import Dialog from '../src/lib/Dialog.svelte';
  import Drawer from '../src/lib/Drawer.svelte';
  import { cards, initialComics, initialUpdates, scenes, species, type SceneId, type Side } from './model';
  import { selectionMotion, valueMotion } from './motion';

  let { scene, side, refined }: { scene: SceneId; side?: Side; refined: boolean } = $props();
  const uid = $props.id();
  const showcase = $derived(side === undefined);
  const appName = $derived(showcase && scene === 'components'
    ? 'Session settings'
    : scenes.find(item => item.value === scene)?.label ?? 'Components');
  let status = $state('');
  let modal = $state(false);
  let drawer = $state(false);
  let modalKind = $state<'review' | 'deck' | 'clear' | 'import' | 'updates' | 'tool'>('review');
  const modalTitle = $derived({
    review: 'Review changes', deck: 'Save sample deck', clear: 'Clear sample deck?',
    import: 'Review sample import', updates: 'Approve sample updates', tool: 'Official tool guidance'
  }[modalKind]);
  function show(kind: typeof modalKind) { modalKind = kind; modal = true; }
  function announce(message: string) { status = message; }

  // Component workflow
  const sessionDefaults = {
    projectName: 'Friday night session',
    notes: 'A shared table, a good deck, and room to experiment.',
    notify: true,
    privateSession: false,
    access: 'invite',
    previewState: 'ready',
    template: 'workshop',
    selectedTemplate: true,
    submitted: false
  };
  let {
    projectName, notes, notify, privateSession, access, previewState, template, selectedTemplate, submitted
  } = $state(sessionDefaults);

  function resetSession() {
    ({
      projectName, notes, notify, privateSession, access, previewState, template, selectedTemplate, submitted
    } = sessionDefaults);
    announce('Session fields reset.');
  }

  async function reviewSession() {
    submitted = true;
    if (projectName.trim()) {
      show('review');
      return;
    }
    announce('Enter a session name before reviewing.');
    await tick();
    const input = document.getElementById(`${uid}-session-name`);
    if (!input) return;
    input.focus({ preventScroll: true });
    input.scrollIntoView({ block: 'center', inline: 'nearest' });
  }

  // Deck composition. Quantities are constrained by this small synthetic collection,
  // not by real game legality rules.
  let search = $state('');
  let aspect = $state('all');
  let onlyOwned = $state(true);
  let players = $state('2');
  let quantities = $state<Record<string, number>>({ 'For Justice!': 2, Energy: 1, Genius: 1, Strength: 1, Mockingbird: 1 });
  let sideboard = $state<string[]>([]);
  let destination = $state('deck');
  const deckCount = $derived(Object.values(quantities).reduce((sum, count) => sum + count, 0));
  const deckCards = $derived(cards.filter(card => (quantities[card.name] ?? 0) > 0));
  const filteredCards = $derived(cards.filter(card =>
    card.name.toLocaleLowerCase().includes(search.toLocaleLowerCase())
    && (aspect === 'all' || card.aspect.toLocaleLowerCase() === aspect)
    && (!onlyOwned || card.owned > 0)));
  function addCard(name: string) {
    const card = cards.find(item => item.name === name);
    if (!card) return;
    if (destination === 'sideboard') {
      if (!sideboard.includes(name)) { sideboard = [...sideboard, name]; announce(`${name} added to the sample sideboard.`); }
      return;
    }
    if ((quantities[name] ?? 0) >= card.owned) return;
    quantities[name] = (quantities[name] ?? 0) + 1;
    announce(`${name} added. ${deckCount} cards in the sample deck.`);
  }
  function removeCard(name: string) {
    quantities[name] = Math.max(0, (quantities[name] ?? 0) - 1);
    announce(`${name} removed. ${deckCount} cards in the sample deck.`);
  }

  // Two friends, six picks apiece, snake order; one species across this sample series.
  let picked = $state<{ name: string; player: number }[]>([]);
  let candidate = $state('Bulbasaur');
  let shortlist = $state<string[]>(['Bulbasaur', 'Squirtle', 'Pikachu']);
  let shortlistOnly = $state(false);
  let draftSearch = $state('');
  const draftOrder = [0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0] as const;
  const currentPlayer = $derived<number>(picked.length < draftOrder.length ? draftOrder[picked.length] : -1);
  const turnLabel = $derived(currentPlayer === -1 ? 'Draft complete' : currentPlayer === 0 ? 'Your turn' : 'Jamie’s turn');
  const remaining = $derived(species.filter(item => !picked.some(pick => pick.name === item.name)));
  const availableSpecies = $derived(remaining.filter(item =>
    item.name.toLocaleLowerCase().includes(draftSearch.toLocaleLowerCase()) && (!shortlistOnly || shortlist.includes(item.name))));
  const selectedSpecies = $derived(species.find(item => item.name === candidate) ?? species[0]);
  const candidateAvailable = $derived(!picked.some(item => item.name === candidate));
  const candidateShortlisted = $derived(shortlist.includes(candidate));
  function toggleShortlist() {
    shortlist = candidateShortlisted ? shortlist.filter(item => item !== candidate) : [...shortlist, candidate];
  }
  function draftPick(opponent = false) {
    const choice = opponent ? remaining[0] : remaining.find(item => item.name === candidate);
    if (!choice || currentPlayer < 0 || (!opponent && currentPlayer !== 0)) return;
    const player = currentPlayer;
    picked = [...picked, { name: choice.name, player }];
    candidate = remaining.find(item => item.name !== choice.name)?.name ?? choice.name;
    announce(`${choice.name} drafted for ${player === 0 ? 'your team' : 'Jamie’s team'}. ${12 - picked.length} picks remain.`);
  }
  function resetDraft() { picked = []; candidate = 'Bulbasaur'; announce('Sample draft reset. You pick first.'); }

  // Comic Desk is a library manager, not a reader.
  let comics = $state(initialComics.map(item => ({ ...item })));
  let comicSearch = $state('');
  let unreadOnly = $state(false);
  let comicSort = $state('title');
  let selectedComic = $state('orbit');
  const visibleComics = $derived(comics.filter(item =>
    item.title.toLocaleLowerCase().includes(comicSearch.toLocaleLowerCase()) && (!unreadOnly || item.unread > 0))
    .sort((a, b) => comicSort === 'unread' ? b.unread - a.unread || a.title.localeCompare(b.title) : a.title.localeCompare(b.title)));
  const comic = $derived(visibleComics.find(item => item.id === selectedComic) ?? visibleComics[0]);
  const unreadTotal = $derived(comics.reduce((sum, item) => sum + item.unread, 0));
  let imported = $state(false);
  function markRead() {
    if (!comic?.unread) return;
    const { id, title } = comic;
    comics = comics.map(item => item.id === id ? { ...item, unread: 0 } : item);
    announce(`${title} marked as read in this sample library.`);
  }

  // Update Hub never touches the host system.
  let tab = $state('updates');
  type UpdateId = typeof initialUpdates[number]['id'];
  let selectedUpdates = $state<UpdateId[]>(['canvas', 'notes']);
  let completed = $state<UpdateId[]>([]);
  let approvalIds = $state<UpdateId[]>([]);
  let activities = $state<string[]>([]);
  const pendingUpdates = $derived(initialUpdates.filter(item => !completed.includes(item.id)));
  const visibleUpdates = $derived(pendingUpdates.filter(item => tab === (item.manual ? 'manual' : 'updates')));
  const visibleSelection = $derived(visibleUpdates.filter(item => selectedUpdates.includes(item.id)));
  const approvedUpdates = $derived(visibleSelection.filter(item => approvalIds.includes(item.id)));
  const tabs = $derived([
    { value: 'updates', label: `Updates (${pendingUpdates.filter(item => !item.manual).length})` },
    { value: 'manual', label: `Manual review (${pendingUpdates.filter(item => item.manual).length})` },
    { value: 'tools', label: 'Official tools' },
    { value: 'activity', label: `Activity (${activities.length})` }
  ]);
  function toggleUpdate(id: UpdateId) {
    selectedUpdates = selectedUpdates.includes(id) ? selectedUpdates.filter(item => item !== id) : [...selectedUpdates, id];
  }
  function reviewUpdates() {
    approvalIds = visibleSelection.map(item => item.id);
    if (approvalIds.length) show('updates');
  }
  function confirm() {
    if (modalKind === 'clear') {
      quantities = {}; sideboard = []; announce('Sample deck and sideboard cleared. Add cards from your collection to start again.');
    } else if (modalKind === 'deck') {
      announce(`Sample Spider-Man deck saved for ${players} players in this preview (${deckCount} cards). No real legality check was performed.`);
    } else if (modalKind === 'import') {
      imported = true;
      comics = [...comics, { id: 'tide', title: 'Low Tide Dispatch', publisher: 'Small Hours', issues: 3, unread: 3, gaps: 'None', initials: 'LT', year: '2026' }];
      selectedComic = 'tide';
      announce('Imported 3 synthetic issues of Low Tide Dispatch. No files were read.');
    } else if (modalKind === 'updates') {
      const ids = approvedUpdates.map(item => item.id);
      activities = [...approvedUpdates.map(item => `${item.name} ${item.to} — sample completion; nothing was installed.`), ...activities];
      completed = [...completed, ...ids];
      selectedUpdates = selectedUpdates.filter(id => !ids.includes(id));
      announce(`Simulation complete: ${ids.length} sample updates. No system changes.`);
    } else if (modalKind === 'review') {
      submitted = true; announce(`“${projectName}” saved in this preview only.`);
    }
    modal = false;
  }
</script>

{#snippet changingValue(value: string | number)}<span class="ob-value" use:valueMotion={refined ? value : undefined}><span>{value}</span></span>{/snippet}

<div class="lab-scene">
  <header class="lab-appbar">
    <span class="lab-app-mark" aria-hidden="true">{scene === 'deck' ? 'MC' : scene === 'draft' ? 'PD' : scene === 'comics' ? 'CD' : scene === 'updates' ? 'UH' : 'UI'}</span>
    <div><strong>{appName}</strong><span>{scene === 'deck' ? 'Collection / Deck workshop' : scene === 'draft' ? 'Kanto series / Gym 01' : scene === 'comics' ? 'Your library / Overview' : scene === 'updates' ? 'Desktop / Review queue' : 'Workspace / Session settings'}</span></div>
    <span class="lab-sample">Sample data</span>
  </header>

  {#if scene === 'deck'}
    <div class="lab-scene-heading"><div><p class="lab-eyebrow">DECK WORKSHOP</p><h3>Friendly neighborhood Justice</h3><p>Spider-Man · Justice · Sample deck</p></div><span class="lab-stat">{@render changingValue(deckCount)}<small>cards</small></span></div>
    <div class="lab-hero-strip lab-texture"><div class="lab-identity" aria-hidden="true">SM<span>01</span></div><div><strong>Spider-Man</strong><p>A little control. A well-timed rescue.</p><span class="lab-tag">Justice</span> <span class="lab-tag">Owned collection</span></div></div>
    <div class="lab-deck-settings">
      <Select {@attach refined ? selectionMotion : undefined} label="Players" bind:value={players} options={[1, 2, 3, 4].map(n => ({ value: String(n), label: `${n} ${n === 1 ? 'player' : 'players'}` }))} />
      <Select {@attach refined ? selectionMotion : undefined} label="Add cards to" bind:value={destination} options={[{ value: 'deck', label: 'Main deck' }, { value: 'sideboard', label: 'Sideboard' }]} />
    </div>
    <div class="lab-workspace-split">
      <section class="lab-catalog" aria-label="Card collection">
        <div class="lab-section-label"><h4>Your collection</h4><span>{filteredCards.length} cards</span></div>
        <TextField label="Search cards" type="search" placeholder="Find a card…" bind:value={search} />
        <div class="lab-filter-row"><Select {@attach refined ? selectionMotion : undefined} label="Aspect" bind:value={aspect} options={[{ value: 'all', label: 'All aspects' }, { value: 'justice', label: 'Justice' }, { value: 'basic', label: 'Basic' }, { value: 'aggression', label: 'Aggression' }]} /><Checkbox label="Owned only" bind:checked={onlyOwned} /></div>
        <div class="lab-card-list">
          {#each filteredCards as card (card.name)}
            <div class="lab-card-row">
              <span class="lab-cost" aria-label="Cost {card.cost}">{card.cost}</span>
              <div><strong>{card.name}</strong><small>{card.aspect} · {card.kind} · {card.owned} owned</small></div>
              <Button
                class="lab-add-card"
                variant="secondary"
                aria-label="Add {card.name}"
                disabled={destination === 'deck' ? (quantities[card.name] ?? 0) >= card.owned : sideboard.includes(card.name)}
                onclick={() => addCard(card.name)}
              >
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <path d="M3 9h12M9 3v12" />
                </svg>
              </Button>
            </div>
          {:else}<Notice kind="empty">No cards match. Clear your search or choose another aspect.</Notice>{/each}
        </div>
      </section>
      <section class="lab-composition lab-texture" aria-label="Deck composition">
        <div class="lab-section-label"><h4>Your deck</h4><span>{@render changingValue(deckCount)} cards</span></div>
        {#each deckCards as card (card.name)}
          <div class="lab-deck-entry">
            <div><strong>{card.name}</strong><small>{card.kind}</small></div>
            <span class="lab-quantity">{@render changingValue(quantities[card.name])}×</span>
            <Button
              class={refined ? 'lab-raised lab-remove-card' : undefined}
              variant="secondary"
              aria-label="Remove {card.name}"
              onclick={() => removeCard(card.name)}
            >
              {#if refined}
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <path d="M3 9h12" />
                </svg>
              {:else}−{/if}
            </Button>
          </div>
        {:else}<p class="lab-muted">An open slot for a new idea. Add a card to get started.</p>{/each}
        <div class="lab-section-label lab-sideboard-heading"><h4>Sideboard</h4><span>{@render changingValue(sideboard.length)}</span></div>
        {#each sideboard as name (name)}<div class="lab-deck-entry"><strong>{name}</strong><button class="lab-text-button" aria-label="Remove {name} from sideboard" onclick={() => { sideboard = sideboard.filter(item => item !== name); announce(`${name} removed from the sideboard.`); }}>Remove</button></div>{:else}<p class="lab-muted">Keep alternatives here. Choose “Sideboard” above.</p>{/each}
        <p class="lab-footnote">Small sample collection. Counts illustrate composition, not real deck legality.</p>
      </section>
    </div>
    <div class="lab-scene-actions"><Button disabled={deckCount === 0} onclick={() => show('deck')}>Save deck</Button><Button variant="secondary" onclick={() => drawer = true}>View details</Button><button class="lab-text-button lab-danger" disabled={deckCount === 0 && sideboard.length === 0} onclick={() => show('clear')}>Clear deck</button></div>

  {:else if scene === 'draft'}
    <div class="lab-scene-heading"><div><p class="lab-eyebrow">PEWTER GYM / SNAKE DRAFT</p><h3>A good team starts here.</h3><p>Two friends. Six Pokémon each. One pick per species.</p></div></div>
    <div class="lab-turn lab-texture"><span class="lab-turn-dot" aria-hidden="true"></span><div><strong>{turnLabel}</strong><span>Round {Math.min(6, Math.floor(picked.length / 2) + 1)} of 6 · Pick {Math.min(12, picked.length + 1)} / 12 · {remaining.length} remaining</span></div><span class="lab-tag">Snake order</span></div>
    <div class="lab-team-board">
      {#each ['Your team', 'Jamie’s team'] as player, index (player)}
        <section class="lab-team" data-active={currentPlayer === index}><div class="lab-section-label"><h4>{player}</h4><span>{picked.filter(item => item.player === index).length} / 6</span></div><div class="lab-team-slots">{#each Array.from({ length: 6 }, (_, slot) => slot) as slot (slot)}{@const pick = picked.filter(item => item.player === index)[slot]}<span class="lab-team-slot" data-filled={!!pick}>{@render changingValue(pick?.name ?? `${slot + 1}`)}</span>{/each}</div></section>
      {/each}
    </div>
    <div class="lab-workspace-split lab-draft-board">
      <section aria-label="Available species"><TextField label="Search species" type="search" placeholder="Search the remaining pool…" bind:value={draftSearch} /><div class="lab-filter-row"><Checkbox label="Shortlist only" bind:checked={shortlistOnly} /><span class="lab-muted">{availableSpecies.length} available</span></div><div class="lab-species-list">
        {#each availableSpecies as item (item.name)}<SelectableRow selected={candidate === item.name} onclick={() => candidate = item.name}><span class="lab-row-title">{item.name}{#if shortlist.includes(item.name)}<span class="lab-tag">Shortlist</span>{/if}</span><small>{item.type}</small></SelectableRow>{:else}<Notice kind="empty">No species here. Try another search or turn off the shortlist filter.</Notice>{/each}
      </div></section>
      <section class="lab-species-preview lab-texture" aria-label="Species preview">
        <div class="lab-species-notes">
          {#key selectedSpecies.name}
            <div class="lab-species-art" aria-hidden="true">{selectedSpecies.name.slice(0, 2).toUpperCase()}<span>FIELD NOTES / 01</span></div>
          {/key}
          <p class="lab-eyebrow">SPECIES PREVIEW</p>
          <h4>{selectedSpecies.name}</h4>
          <span class="lab-tag">{selectedSpecies.type}</span>
          <dl class="lab-stats">
            <div>
              <dt>HP</dt>
              <dd>{selectedSpecies.hp}<span class="lab-stat-track" aria-hidden="true"><span class="ob-meter-fill" style:--ob-meter-value={selectedSpecies.hp / 100}></span></span></dd>
            </div>
            <div>
              <dt>Attack</dt>
              <dd>{selectedSpecies.attack}<span class="lab-stat-track" aria-hidden="true"><span class="ob-meter-fill" style:--ob-meter-value={selectedSpecies.attack / 100}></span></span></dd>
            </div>
            <div>
              <dt>Speed</dt>
              <dd>{selectedSpecies.speed}<span class="lab-stat-track" aria-hidden="true"><span class="ob-meter-fill" style:--ob-meter-value={selectedSpecies.speed / 100}></span></span></dd>
            </div>
          </dl>
        </div>
        <div class="lab-draft-actions">
          <strong aria-live="polite">{selectedSpecies.name} · {turnLabel}</strong>
          {#if refined}
            <Button variant="secondary" class="lab-raised lab-bookmark" aria-label="Shortlist" aria-pressed={candidateShortlisted} onclick={toggleShortlist}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill={candidateShortlisted ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
                <path d="M3 14V3a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v11l-5-3.5Z" />
              </svg>
              <span class="lab-bookmark-label">Shortlist</span>
            </Button>
          {:else}
            <button class="lab-text-button" onclick={toggleShortlist}>{candidateShortlisted ? 'Remove from shortlist' : 'Add to shortlist'}</button>
          {/if}
          <Button disabled={!candidateAvailable || currentPlayer !== 0} onclick={() => draftPick()}>Draft {selectedSpecies.name}</Button>
        </div>
        <p class="lab-footnote">Species are unique across this sample series. No multiplayer connection.</p>
      </section>
    </div>
    <div class="lab-scene-actions"><Button variant="secondary" disabled={currentPlayer !== 1} onclick={() => draftPick(true)}>Simulate opponent pick</Button><button class="lab-text-button" onclick={resetDraft}>Reset draft</button></div>

  {:else if scene === 'comics'}
    <div class="lab-scene-heading">
      <div><p class="lab-eyebrow">LIBRARY OVERVIEW</p><h3>A little order for your panels.</h3><p>{comics.length} series · {comics.reduce((sum, item) => sum + item.issues, 0)} issues · {@render changingValue(unreadTotal)} unread</p></div>
      <Button class={refined ? 'lab-raised lab-review-import' : undefined} variant="secondary" disabled={imported} onclick={() => show('import')}>{imported ? 'Sample imported' : 'Review import'}</Button>
    </div>
    <TextField label="Search library" type="search" placeholder="Find a series…" bind:value={comicSearch} />
    <div class="lab-filter-row"><Checkbox label="Unread only" bind:checked={unreadOnly} /><Select {@attach refined ? selectionMotion : undefined} label="Sort library" bind:value={comicSort} options={[{ value: 'title', label: 'Title A–Z' }, { value: 'unread', label: 'Most unread' }]} /></div>
    <div class="lab-library-list" aria-label="Comic series">
      {#each visibleComics as item (item.id)}<SelectableRow selected={comic?.id === item.id} onclick={() => selectedComic = item.id}><span class="lab-comic-row"><span class="lab-comic-cover" aria-hidden="true">{item.initials}<small>{item.year}</small></span><span><strong>{item.title}</strong><small>{item.publisher}</small><span class="lab-comic-counts">{item.issues} issues · {@render changingValue(item.unread)} unread · Gaps: {item.gaps}</span></span></span></SelectableRow>{:else}<Notice kind="empty">No matching series. Clear search or turn off “Unread only” to see your library.</Notice>{/each}
    </div>
    {#if comic}<section class="lab-comic-details lab-texture" aria-label="Selected series details"><div class="lab-section-label"><h4>{comic.title}</h4><span class="lab-tag lab-reading-state" data-caught-up={comic.unread === 0}>{@render changingValue(comic.unread ? `${comic.unread} unread` : 'Caught up')}</span></div><p>Collection gaps: {comic.gaps}. {comic.unread ? 'Your next reading session is ready when you are.' : 'All collected issues are marked as read.'}</p><div class="lab-scene-actions"><Button disabled={comic.unread === 0} onclick={markRead}>Mark as read</Button><Button variant="secondary" onclick={() => drawer = true}>View details</Button></div></section>{/if}
    <p class="lab-footnote">Fictional titles. Library actions change this preview only; no folders or files are accessed.</p>

  {:else if scene === 'updates'}
    <div class="lab-scene-heading"><div><p class="lab-eyebrow">REVIEW BEFORE YOU RUN</p><h3>Your update queue, considered.</h3><p>A sample desktop review. Nothing gets installed.</p></div></div>
    <div class={['lab-tabs', { 'study-tabs': refined }]} role="group" aria-label="Update Hub views"
      style:--tab-count={refined ? tabs.length : undefined}
      style:--active-tab={refined ? tabs.findIndex(item => item.value === tab) : undefined}>
      {#if refined}<span class="study-indicator" aria-hidden="true"></span>{/if}
      {#each tabs as item, i (item.value)}
        <button type="button" class="lab-tab" aria-pressed={tab === item.value} onclick={() => tab = item.value}>
          {item.label}
          {#if refined}<span class="study-tab-ink" aria-hidden="true" style:--tab-index={i}>{item.label}</span>{/if}
        </button>
      {/each}
    </div>
    {#if tab === 'updates' || tab === 'manual'}
      <div class="lab-section-label"><h4>{tab === 'manual' ? 'Needs a human look' : 'Ready for review'}</h4><span>{visibleSelection.length} selected</span></div>
      {#if tab === 'manual'}<Notice>These sample packages need publisher verification. Review the source before approving.</Notice>{/if}
      <div class="lab-update-list">{#each visibleUpdates as item (item.id)}<SelectableRow selected={selectedUpdates.includes(item.id)} onclick={() => toggleUpdate(item.id)}><span class="lab-row-title"><strong>{item.name}</strong><span class="lab-tag">{item.manual ? 'Check source' : 'Verified'}</span></span><small>{item.from} → {item.to} · {item.source}</small><span class="lab-update-note">{item.note}</span></SelectableRow>{:else}<Notice kind="success">This queue is clear. Sample completions are recorded in Activity.</Notice>{/each}</div>
      <div class="lab-review-bar lab-texture"><div><strong>{visibleSelection.length} sample updates selected</strong><p>Approval is explicit. Execution is simulated.</p></div><Button disabled={!visibleSelection.length} onclick={reviewUpdates}>Review selected</Button></div>
    {:else if tab === 'activity'}
      <div class="lab-section-label"><h4>Activity</h4><span>This preview only</span></div>{#if activities.length}<ol class="lab-activity">{#each activities as activity, index (`${index}-${activity}`)}<li><span class="lab-activity-check" aria-hidden="true">✓</span><div><strong>Sample completed</strong><p>{activity}</p></div></li>{/each}</ol>{:else}<Notice kind="empty">No sample runs yet. Select an update and review it to try the approval flow.</Notice>{/if}
    {:else}
      <div class="lab-tools lab-texture"><p class="lab-eyebrow">OFFICIAL TOOLS</p><h4>Some updates belong with their publisher.</h4><p>Use an application’s own updater when a package source cannot be verified. This playground opens guidance only, never a system tool.</p><Button variant="secondary" onclick={() => show('tool')}>Read tool guidance</Button></div>
    {/if}
    <div class="lab-scene-actions"><button class="lab-text-button" onclick={() => { completed = []; selectedUpdates = ['canvas', 'notes']; activities = []; tab = 'updates'; announce('Sample update queue reset.'); }}>Reset sample queue</button></div>

  {:else}
    <div class="lab-scene-heading"><div><p class="lab-eyebrow">COMPONENTS IN CONTEXT</p><h3>Set up a shared session.</h3><p>Real controls, one small workflow.</p></div><ActionMenu label="Session actions" actions={[{ label: 'Use a fresh name', run: () => { projectName = 'Untitled session'; announce('Session name reset.'); } }, { label: 'Clear session notes', run: () => { notes = ''; announce('Notes cleared.'); } }]} /></div>
    <div class="lab-component-form">
      <div class="lab-form-heading"><span class="lab-step">01</span><h4>The essentials</h4></div>
      <TextField id="{uid}-session-name" label="Session name" bind:value={projectName} maxlength={80} error={submitted && !projectName.trim() ? 'A session name is required.' : undefined} />
      <Textarea label="Session notes" rows={3} bind:value={notes} hint="A little context for the people you invite." />
      {#snippet sessionTemplate()}
        <Select {@attach refined ? selectionMotion : undefined} label="Session template" bind:value={template} options={[{ value: 'workshop', label: 'Workshop' }, { value: 'game', label: 'Game night' }, { value: 'review', label: 'Design review' }]} />
      {/snippet}
      {#if showcase}
        {@render sessionTemplate()}
      {:else}
        <div class="lab-two-fields">
          {@render sessionTemplate()}
          <Select {@attach refined ? selectionMotion : undefined} label="Preview state" bind:value={previewState} options={[{ value: 'ready', label: 'Ready' }, { value: 'loading', label: 'Loading example' }, { value: 'empty', label: 'Empty example' }, { value: 'error', label: 'Error example' }, { value: 'success', label: 'Success example' }]} />
        </div>
      {/if}
      <div class="lab-form-heading"><span class="lab-step">02</span><h4>Make it yours</h4></div>
      <RadioGroup label="Who can join?" name="{uid}-access" bind:value={access} options={[{ value: 'invite', label: 'Invite only' }, { value: 'team', label: 'Everyone on the team' }]} />
      <div class="lab-preferences"><Checkbox label="Send a sample reminder" bind:checked={notify} /><Switch label="Private session" bind:checked={privateSession} /></div>
      <SelectableRow selected={selectedTemplate} onclick={() => selectedTemplate = !selectedTemplate}><strong>Keep the shared checklist</strong><small>{selectedTemplate ? 'Included: notes, decisions, and next steps' : 'Not included in this session'}</small></SelectableRow>
      {#if previewState === 'loading'}<Notice kind="loading">Loading example — a static state preview, not a running request.</Notice>
      {:else if previewState === 'empty'}<Notice kind="empty">No guests yet. Invite someone after saving your session.</Notice>
      {:else if previewState === 'error'}<Notice kind="error">Example error: the sample invitation could not be sent. Your notes are safe.</Notice>
      {:else if previewState === 'success'}<Notice kind="success">Example success: your shared session is ready.</Notice>
      {:else}<Notice>This is a local component sample. No invitations are sent.</Notice>{/if}
      <div class="lab-scene-actions"><Button onclick={reviewSession}>Review changes</Button><Button variant="secondary" onclick={() => drawer = true}>View details</Button><button class="lab-text-button" onclick={resetSession}>Reset</button></div>
    </div>
  {/if}

  <div class="lab-scene-status" role="status" aria-live="polite">{status || (showcase ? 'Interactive sample · Changes apply only to this preview.' : 'Interactive sample · Changes in this pane do not affect the other exploration.')}</div>

  <Dialog title={modalTitle} bind:open={modal}>
    <div class="lab-dialog-content">
      {#if modalKind === 'deck'}<p>Keep this sample direction?</p><dl class="lab-review-list"><div><dt>Hero / aspect</dt><dd>Spider-Man / Justice</dd></div><div><dt>Composition</dt><dd>{deckCount} cards · {sideboard.length} sideboard</dd></div><div><dt>Table</dt><dd>{players} players</dd></div></dl><Notice>No account or real deck save. This confirms your sample workflow only.</Notice>
      {:else if modalKind === 'clear'}<p>{showcase ? 'This removes all cards and sideboard choices from the sample deck.' : `This removes all cards and sideboard choices in Exploration ${side}. The other pane is unchanged.`}</p>
      {:else if modalKind === 'import'}<p>Review 3 synthetic issues before adding them to the sample library.</p><div class="lab-import-summary"><strong>Low Tide Dispatch #1–3</strong><small>Small Hours · 2026 · 3 new / 0 duplicates</small></div><Notice>No file picker, folder scan, or real import will run.</Notice>
      {:else if modalKind === 'updates'}<p>Approve only the sample updates you’ve selected.</p><ul class="lab-approval-list">{#each approvedUpdates as item (item.id)}<li><strong>{item.name}</strong><span>{item.from} → {item.to}</span><small>{item.source}</small></li>{/each}</ul><Notice>Confirm simulates completion. No software is downloaded, installed, or launched.</Notice>
      {:else if modalKind === 'tool'}<ol class="lab-guidance"><li>Open the application yourself.</li><li>Find its built-in “Check for updates” command.</li><li>Verify the publisher and release notes before proceeding.</li></ol><Notice>Guidance only. This sample has no access to your installed apps.</Notice>
      {:else}<p>Review your session before saving it in this preview.</p><dl class="lab-review-list"><div><dt>Session</dt><dd>{projectName}</dd></div><div><dt>Template</dt><dd>{template}</dd></div><div><dt>Access</dt><dd>{privateSession ? 'Private' : access === 'invite' ? 'Invite only' : 'Team'}</dd></div><div><dt>Reminder / checklist</dt><dd>{notify ? 'On' : 'Off'} / {selectedTemplate ? 'Included' : 'Not included'}</dd></div></dl><TextField label="Review note" placeholder="Optional, sample only" />{/if}
      <div class="lab-scene-actions">{#if modalKind !== 'tool'}<Button class={modalKind === 'clear' ? 'lab-danger-button' : undefined} onclick={confirm}>{modalKind === 'updates' ? 'Confirm simulation' : modalKind === 'clear' ? 'Confirm clear deck' : modalKind === 'import' ? 'Import sample issues' : modalKind === 'deck' ? 'Confirm sample save' : 'Confirm changes'}</Button>{/if}<button class="lab-text-button" onclick={() => modal = false}>{modalKind === 'tool' ? 'Done' : 'Cancel'}</button></div>
    </div>
  </Dialog>
  <Drawer title={scene === 'comics' ? comic?.title ?? 'Series details' : scene === 'deck' ? 'Sample deck details' : 'Session details'} bind:open={drawer}>
    <div class="lab-dialog-content"><p class="lab-eyebrow">{showcase ? 'SAMPLE DATA' : `EXPLORATION ${side} / SAMPLE DATA`}</p>
      {#if scene === 'comics' && comic}<dl class="lab-review-list"><div><dt>Publisher</dt><dd>{comic.publisher}</dd></div><div><dt>Collected</dt><dd>{comic.issues} issues</dd></div><div><dt>Unread</dt><dd>{comic.unread}</dd></div><div><dt>Gaps</dt><dd>{comic.gaps}</dd></div></dl><p>A management view of your collection. There is no comic reader or real filesystem connection here.</p>
      {:else if scene === 'deck'}<dl class="lab-review-list"><div><dt>Hero</dt><dd>Spider-Man</dd></div><div><dt>Aspect</dt><dd>Justice</dd></div><div><dt>Cards</dt><dd>{deckCount}</dd></div><div><dt>Sideboard</dt><dd>{sideboard.length}</dd></div><div><dt>Players</dt><dd>{players}</dd></div></dl><Notice>Representative catalog only. This is not a legal deck validation.</Notice>
      {:else}<h4>{projectName || 'Untitled session'}</h4><p>{notes || 'No session notes yet.'}</p><Notice>{showcase ? 'Review your changes before saving this sample session.' : 'Dialog and drawer colors follow this pane, independently of the other exploration.'}</Notice>{/if}
    </div>
  </Drawer>
</div>
