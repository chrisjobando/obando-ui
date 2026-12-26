<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import logo from '../brand/glasses.svg';
  import Button from '../src/lib/Button.svelte';
  import Dropdown from '../src/lib/Dropdown.svelte';
  import Select from '../src/lib/Select.svelte';
  import Switch from '../src/lib/Switch.svelte';
  import TextField from '../src/lib/TextField.svelte';
  import { refinedHybrid } from '../src/lib/refined';
  import ComponentReference from './ComponentReference.svelte';
  import DropdownStudio from './DropdownStudio.svelte';
  import DisclosureStudy from './DisclosureStudy.svelte';
  import FeedbackStudio from './FeedbackStudio.svelte';
  import GestureStudy from './GestureStudy.svelte';
  import InteractionStudio from './InteractionStudio.svelte';
  import LogoStudy from './LogoStudy.svelte';
  import MotionStudio from './MotionStudio.svelte';
  import NavigationStudio from './NavigationStudio.svelte';
  import RecoveryStudy from './RecoveryStudy.svelte';
  import Scene from './Scene.svelte';
  import SearchCompareStudio from './SearchCompareStudio.svelte';
  import SurfaceStudio from './SurfaceStudio.svelte';
  import TestBench from './TestBench.svelte';
  import TooltipStudy from './TooltipStudy.svelte';
  import TouchStudio from './TouchStudio.svelte';
  import TurnAlertsStudio from './TurnAlertsStudio.svelte';
  import TypographyStudio from './TypographyStudio.svelte';
  import UndoStudy from './UndoStudy.svelte';
  import ZoomStudy from './ZoomStudy.svelte';
  import './studies.css';
  import { backgroundMotion, caretReveal, magneticPress, playgroundAttraction, selectionMotion, tabMotion, trackFieldFocus } from './motion';
  import {
    accents, backgrounds, compareConfigs, defaultConfig, defaults, densities, motionModes, parseSaved,
    scenes, secondaries, sides, LAB_VERSION, STORAGE_KEY, summary,
    type Config, type Favorite, type SavedLab, type SceneId, type Side, type Theme
  } from './model';

  const uid = $props.id();
  const experiments = [
    { hash: '#logo', label: 'Light logo', title: 'Light mode logo', study: LogoStudy, approved: true,
      hint: 'Ink violet with Pewter wire is approved. Compare the previous logo or try another combination in this preview.' },
    { hash: '#recovery', label: 'Recovery', title: 'Feedback and recovery', study: RecoveryStudy, approved: true,
      hint: 'Try the same action with different replies. When is it safe to try again?' },
    { hash: '#tooltips', label: 'Tooltips', title: 'Tooltips', study: TooltipStudy, approved: true,
      hint: 'Shared delay is the approved timing. Hover over one tool, then move to its neighbor.' },
    { hash: '#gestures', label: 'Gestures', title: 'Gesture physics', study: GestureStudy, approved: true,
      hint: 'Release velocity and edge resistance are both approved. Flick a cover or pull past the first or last cover.' },
    { hash: '#disclosure', label: 'Disclosure', title: 'Progressive disclosure', study: DisclosureStudy, approved: true,
      hint: 'Both editors are approved. Edit a reminder in place or open the adaptive sheet over the list.' },
    { hash: '#zoom', label: 'Zoom', title: 'Semantic zoom', study: ZoomStudy, approved: true,
      hint: 'Drill-down is approved. Find the missing issues of Signal / Noise from Northstar Press, then return to the full library.' },
    { hash: '#undo', label: 'Undo', title: 'Undo or confirm?', study: UndoStudy, approved: true,
      hint: 'Lift is the approved row motion. Remove a title, then undo or add it back to see the reverse movement.' }
  ];
  const primaryStudios = experiments.filter(item => !item.approved);
  const approved = experiments.filter(item => item.approved).map(({ hash, title }) => ({ hash, label: title }))
    .sort((a, b) => a.label.localeCompare(b.label, 'en'));
  const studios = [
    { hash: '#dropdown', label: 'Dropdown' },
    { hash: '#feedback', label: 'Feedback' },
    { hash: '#interactions', label: 'Interaction studio' },
    { hash: '#motion', label: 'Motion' },
    { hash: '#navigation', label: 'Navigation' },
    { hash: '#reference', label: 'Reference' },
    { hash: '#search-compare', label: 'Search & compare' },
    { hash: '#showcase', label: 'Showcase' },
    { hash: '#styles', label: 'Style lab' },
    { hash: '#surfaces', label: 'Surface studio' },
    { hash: '#test-bench', label: 'Test bench' },
    { hash: '#touch', label: 'Touch studio' },
    { hash: '#turn-alerts', label: 'Turn alerts' },
    { hash: '#typography', label: 'Typography' }
  ];
  const sections = [{ title: 'Approved studies', items: approved }, { title: 'Studios', items: studios }];
  function currentPage() {
    const { hash } = window.location;
    if (hash.startsWith('#navigation/')) return '#navigation';
    if (hash.startsWith('#touch/')) return '#touch';
    return experiments.some(item => item.hash === hash) || studios.some(item => item.hash === hash)
      ? hash : primaryStudios[0]?.hash ?? '#undo';
  }
  let lab: HTMLDivElement;
  let page = $state(currentPage());
  const showcase = $derived(page === '#showcase');
  let showcaseScene = $state<SceneId>('deck');
  let showcaseShell = $state<HTMLDivElement>();
  const fullscreenSupported = document.fullscreenEnabled &&
    typeof document.documentElement.requestFullscreen === 'function' && typeof document.exitFullscreen === 'function';
  let fullscreen = $state(!!document.fullscreenElement);
  let fullscreenError = $state('');
  const experiment = $derived(experiments.find(item => item.hash === page));
  const primaryIndex = $derived(primaryStudios.findIndex(item => item.hash === page));
  let extrasOpen = $state(false);
  let replay = $state(0);
  let scene = $state<SceneId>('deck');
  let theme = $state<Theme>('light');
  let configs = $state(defaults());
  let names = $state<Record<Side, string>>({ A: '', B: '' });
  let favorites = $state<Favorite[]>([]);
  let baselineId = $state('');
  const baseline = $derived(favorites.find(item => item.id === baselineId));
  const baselineOptions = $derived([
    { value: '', label: 'Choose a saved favorite' },
    ...favorites.map(item => ({ value: item.id, label: item.name }))
  ]);
  let feedback = $state('Choose a scene and compare settings in A and B.');
  let storageState = $state<'loading' | 'ready' | 'unavailable' | 'unreadable' | 'conflict'>('loading');
  let writeFailed = $state(false);
  // Legacy data can normalize to different JSON without a user edit.
  let lastRaw: string | null;
  let lastSerialized: string;
  const reducedMotion = $derived(prefersReducedMotion.current);
  let settingsOpen = $state(false);

  async function toggleFullscreen() {
    if (!showcaseShell) return;
    fullscreenError = '';
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await showcaseShell.requestFullscreen();
    } catch {
      fullscreenError = fullscreen ? 'Could not exit full screen.' : 'Could not enter full screen.';
    }
  }

  function gridSpeed(config: Config) {
    if (reducedMotion) return 100;
    if (config.motion === 'fixed') return 0;
    return config.motion === 'deep' ? config.speed : 100;
  }

  function motionHint(config: Config, speed: number) {
    if (config.background === 'none') return 'Choose a background to see the grid in this frame.';
    if (reducedMotion) return 'Reduced motion: the grid scrolls with the content.';
    if (config.motion === 'illuminate') return 'Move the pointer inside the frame to light up the grid.';
    if (speed === 0) return 'Scroll inside the frame. Content moves over a fixed grid.';
    if (speed === 100) return 'Scroll inside the frame. The grid moves with the content.';
    return 'Scroll inside the frame. The grid moves slower than the content.';
  }

  const serialized = $derived(JSON.stringify({ version: LAB_VERSION, scene, theme, configs, favorites } satisfies SavedLab));

  onMount(() => {
    try {
      lastRaw = localStorage.getItem(STORAGE_KEY);
    } catch {
      storageState = 'unavailable';
      return;
    }
    if (lastRaw !== null) {
      let saved: SavedLab | null;
      try {
        saved = parseSaved(JSON.parse(lastRaw) as unknown);
      } catch {
        saved = null;
      }
      if (!saved) {
        storageState = 'unreadable';
        return;
      }
      scene = saved.scene;
      theme = saved.theme;
      configs = saved.configs;
      favorites = saved.favorites;
      feedback = 'Your last comparison has been restored.';
    }
    lastSerialized = serialized;
    storageState = 'ready';
  });

  function persist(data: string) {
    try {
      // Check even on explicit replacement: the unreadable data may have changed.
      if (localStorage.getItem(STORAGE_KEY) !== lastRaw) {
        storageState = 'conflict';
        writeFailed = false;
        return;
      }
      localStorage.setItem(STORAGE_KEY, data);
      lastRaw = data;
      lastSerialized = data;
      writeFailed = false;
      storageState = 'ready';
    } catch {
      writeFailed = true;
    }
  }

  $effect(() => {
    if (storageState === 'ready' && serialized !== lastSerialized) persist(serialized);
  });

  function save(side: Side) {
    const name = names[side].trim();
    if (!name) { feedback = `Give Exploration ${side} a favorite name first.`; return; }
    if (favorites.some(item => item.name.trim().toLocaleLowerCase() === name.toLocaleLowerCase())) {
      feedback = `“${name}” already exists. Choose a different name, or remove the saved favorite first.`;
      return;
    }
    if (favorites.length >= 100) { feedback = 'Your shelf is full (100 favorites). Remove one before saving another.'; return; }
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    favorites = [...favorites, { id, name, scene, theme, config: { ...configs[side] } }];
    names[side] = '';
    feedback = `Saved “${name}” from Exploration ${side}.`;
  }
  function load(favorite: Favorite, side: Side) {
    configs[side] = { ...favorite.config };
    scene = favorite.scene;
    theme = favorite.theme;
    feedback = `Loaded “${favorite.name}” into ${side}. Both previews now show ${scenes.find(item => item.value === scene)?.label} in ${theme} mode.`;
  }
  function compareFromBaseline() {
    if (!baseline) return;
    configs = compareConfigs(baseline.config);
    scene = baseline.scene;
    theme = baseline.theme;
    feedback = `Comparing “${baseline.name}” with fixed motion in A and deep motion in B. The saved favorite is unchanged.`;
  }
  function removeFavorite(favorite: Favorite) {
    if (baselineId === favorite.id) baselineId = '';
    favorites = favorites.filter(item => item.id !== favorite.id);
    feedback = `Removed “${favorite.name}”.`;
  }
  function copy(from: Side, to: Side) {
    configs[to] = { ...configs[from] };
    feedback = `Copied Exploration ${from} settings to ${to}. Sample interactions stay independent.`;
  }
  function swap() {
    configs = { A: { ...configs.B }, B: { ...configs.A } };
    feedback = 'Swapped A and B settings. Sample interactions stay in their panes.';
  }
  function reset() {
    configs = defaults();
    scene = 'deck';
    theme = 'light';
    feedback = 'Comparison settings reset. Your saved favorites are unchanged.';
  }
  function exportFavorites() {
    const blob = new Blob([JSON.stringify({ version: LAB_VERSION, favorites }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'obando-lab-favorites.json';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    feedback = 'Favorites exported as JSON. This file contains only your named lab configurations.';
  }

  async function handleHashChange() {
    extrasOpen = false;
    const nextPage = currentPage();
    if (nextPage === page) return;

    const focused = lab.querySelector(':focus');
    const dialogs = lab.querySelectorAll<HTMLDialogElement>('dialog[open]');
    dialogs.forEach(dialog => dialog.close());
    page = nextPage;

    await tick();
    if (dialogs.length || (focused && !focused.getClientRects().length)) {
      lab.querySelector<HTMLElement>('.lab-nav > .ob-tabs [aria-current="page"], .lab-nav .ob-actions > button, .showcase-back')?.focus();
    }
  }

  function resetComparisonScroll(comparison: HTMLDivElement) {
    void scene;
    comparison.querySelectorAll('.lab-viewport').forEach(viewport => viewport.scrollTo(0, 0));
  }
</script>

<svelte:window onhashchange={handleHashChange} />
<svelte:document onfullscreenchange={() => { fullscreen = !!document.fullscreenElement; fullscreenError = ''; }} />

{#snippet darkMode()}
  <Switch label="Dark mode" bind:checked={() => theme === 'dark', (checked: boolean) => { theme = checked ? 'dark' : 'light'; }} />
{/snippet}

{#snippet preview(config: Config, sceneId: SceneId, side?: Side)}
  {const patternId = $derived(side ?? 'showcase')}
  <div class="lab-preview ob-refined-motion" data-motion={config.motion}
    data-surface="layered" data-direction="refined" data-interaction="magnetic" data-tab-style="segment"
    use:magneticPress use:trackFieldFocus use:caretReveal
    data-theme={theme} data-accent={config.accent}
    data-secondary={config.secondary} data-density={config.density}
    style:--ob-dither={config.surfaceDots / 100}>
    <div class="lab-background" data-motion={config.motion} data-pattern={config.background} aria-hidden="true"
      use:backgroundMotion={{ mode: config.motion, speed: config.speed, pattern: config.background }}>
      <svg class="lab-honeycomb" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <!-- 16px across, shared edges drawn exactly once. -->
          <pattern id="{uid}-fine-{patternId}" width="16" height="27.7128" patternUnits="userSpaceOnUse">
            <path d="M8 0L16 4.6188V13.8564L8 18.4752L0 13.8564V4.6188L8 0M8 18.4752V27.7128" fill="none" stroke="currentColor" stroke-width=".5" />
          </pattern>
          <pattern id="{uid}-open-{patternId}" width="40" height="69.282" patternUnits="userSpaceOnUse">
            <path d="M20 0L40 11.547V34.641L20 46.188L0 34.641V11.547L20 0M20 46.188V69.282" fill="none" stroke="currentColor" stroke-width=".5" />
          </pattern>
        </defs>
        <rect class="lab-hex-base" width="100%" height="100%" fill="url(#{uid}-{config.background === 'open' ? 'open' : 'fine'}-{patternId})" />
        <rect class="lab-hex-highlight" width="100%" height="100%" fill="url(#{uid}-{config.background === 'open' ? 'open' : 'fine'}-{patternId})" />
      </svg>
    </div>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable regions need keyboard focus for native scrolling.) -->
    <div class="lab-viewport" role="region" aria-label={side ? `Scrollable preview ${side}` : 'App preview'} tabindex="0">
      {#key sceneId}<Scene scene={sceneId} {side} />{/key}
    </div>
  </div>
{/snippet}

<div class="lab" data-theme={theme} bind:this={lab}>
  {#if experiment}
    <div class="experiment-grid ob-refined ob-honeycomb" data-theme={theme} aria-hidden="true" use:refinedHybrid></div>
  {/if}
  {#if showcase}
    <div class="showcase-shell" bind:this={showcaseShell}>
      <header class="showcase-bar ob-refined" data-theme={theme} use:refinedHybrid>
        <h1 class="lab-sr-only">Obando UI showcase</h1>
        <a class="showcase-back" href="#styles">← Playground</a>
        <select class="ob-control showcase-picker" aria-label="Sample app" bind:value={showcaseScene} {@attach selectionMotion}>
          {#each scenes as item (item.value)}
            <option value={item.value}>{item.value === 'components' ? 'Session settings' : item.label}</option>
          {/each}
        </select>
        {@render darkMode()}
        {#if fullscreenSupported}
          <button type="button" class="lab-text-button showcase-fullscreen" onclick={toggleFullscreen}>
            {fullscreen ? 'Exit full screen' : 'Full screen'}
          </button>
        {/if}
        {#if fullscreenError}<span role="alert">{fullscreenError}</span>{/if}
      </header>
      <main class="showcase-main">
        {#key showcaseScene}
          {@render preview(defaultConfig, showcaseScene)}
        {/key}
      </main>
    </div>
  {:else}
    <header class="lab-masthead ob-refined" data-theme={theme} use:refinedHybrid>
      <div class="lab-brand"><img src={logo} class="brand-glasses" alt="" width="72" height="30" /><div><p class="lab-eyebrow">OBANDO UI / WORKSHOP</p><h1>Design playground</h1></div></div>
      <nav class="lab-nav" aria-label="Playground">
        {#if primaryStudios.length}
          <div class="ob-tabs" style:--ob-tab-count={primaryStudios.length}
            style:--ob-active-tab={primaryIndex} use:tabMotion={primaryIndex} use:playgroundAttraction>
            {#each primaryStudios as item (item.hash)}
              <a href={item.hash} aria-current={page === item.hash ? 'page' : undefined}>{item.label}</a>
            {/each}
          </div>
        {/if}
        <Dropdown label="Extras" bind:open={extrasOpen} variant="secondary">
          {#snippet trigger()}
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <rect x="1" y="1" width="5.5" height="5.5" rx="1" /><rect x="9.5" y="1" width="5.5" height="5.5" rx="1" />
              <rect x="1" y="9.5" width="5.5" height="5.5" rx="1" /><rect x="9.5" y="9.5" width="5.5" height="5.5" rx="1" />
            </svg>
            Extras
          {/snippet}
          {#snippet children(close)}
            <div class="lab-extras">
              {#each sections as section (section.title)}
                <div>
                  <p class="lab-eyebrow">{section.title}</p>
                  {#each section.items as item (item.hash)}
                    <a href={item.hash} aria-current={page === item.hash ? 'page' : undefined}
                      onclick={close}>{item.label}</a>
                  {/each}
                </div>
              {/each}
            </div>
          {/snippet}
        </Dropdown>
      </nav>
      <div class="lab-header-actions">
        {@render darkMode()}
      </div>
    </header>
  {/if}

  <main hidden={page !== '#styles'}>
    <div class="lab-toolbar">
      <div class="lab-scene-picker"><Select label="Scene" bind:value={scene} options={scenes} /></div>
      {#if favorites.length > 0}
        <div class="lab-baseline-picker"><Select label="Saved baseline" bind:value={baselineId} options={baselineOptions} /></div>
        <Button variant="secondary" disabled={!baseline} onclick={compareFromBaseline}>Compare from baseline</Button>
      {/if}
      <div class="lab-actions">
        <Button variant="secondary" onclick={swap}>Swap A / B</Button>
        <button class="lab-text-button" onclick={reset}>Reset defaults</button>
      </div>
    </div>
    <p class="lab-motion-note" role="status">{reducedMotion ? 'Reduced motion is on. Grids scroll with the content.' : 'Scroll inside each preview to compare grid motion.'}</p>
    {#if storageState === 'unreadable'}
      <p class="lab-storage-warning" role="status">
        Saved lab data is unreadable or from an unsupported version. Saving is paused. Replace the saved data only if you want to keep this tab’s comparison and favorites instead.
        <button type="button" class="lab-text-button" style:color="inherit" onclick={() => persist(serialized)}>Replace unreadable data</button>
      </p>
    {:else if storageState === 'conflict'}
      <p class="lab-storage-warning" role="status">Saved lab data changed in another tab. Saving has stopped in this tab. Export any favorites you want to keep, then reload to see the latest saved comparison.</p>
    {:else if storageState === 'unavailable'}
      <p class="lab-storage-warning" role="status">Browser storage is unavailable. You can still compare and save favorites for this visit; refresh may lose them.</p>
    {/if}
    {#if writeFailed}
      <p class="lab-storage-warning" role="status">Could not persist this comparison in browser storage (blocked or full). Keep this tab open or export your favorites.</p>
    {/if}

    <div class="lab-comparison" {@attach resetComparisonScroll}>
      {#each sides as side (side)}
        {const speed = $derived(gridSpeed(configs[side]))}
        {const adjustable = $derived(configs[side].motion === 'deep' && !reducedMotion)}
        <section class="lab-exploration" aria-label="Exploration {side}">
          <div class="lab-exploration-heading">
            <div class="lab-pane-title"><span class="lab-letter">{side}</span><div><h2>Exploration {side}</h2><p>{theme} / {backgrounds.find(item => item.value === configs[side].background)?.label}</p></div></div>
            <button class="lab-text-button" onclick={() => copy(side, side === 'A' ? 'B' : 'A')} aria-label="Copy {side} to {side === 'A' ? 'B' : 'A'}">Copy to {side === 'A' ? 'B' : 'A'} →</button>
          </div>
          <details class="lab-settings" bind:open={settingsOpen}>
            <summary><span>Appearance settings</span><span class="lab-settings-summary">{configs[side].accent} · {configs[side].surfaceDots}% dots</span></summary>
            <div class="lab-settings-grid">
              <Select label="Background {side}" bind:value={configs[side].background} options={backgrounds} />
              <Select label="Accent {side}" bind:value={configs[side].accent} options={accents} />
              <Select label="Density {side}" bind:value={configs[side].density} options={densities} />
              <Select label="Secondary buttons {side}" bind:value={configs[side].secondary} options={secondaries} />
              <div class="lab-range"><label for="{uid}-dots-{side}">Surface dots {side}<output for="{uid}-dots-{side}">{configs[side].surfaceDots}%</output></label><input id="{uid}-dots-{side}" aria-label="Surface dots {side}" type="range" min="0" max="4" step="1" bind:value={configs[side].surfaceDots} /></div>
            </div>
          </details>
          <div class="lab-motion-controls">
            <Select label="Motion {side}" bind:value={configs[side].motion} options={motionModes} aria-describedby="{uid}-motion-{side}" />
            <div class="lab-range">
              <label for="{uid}-speed-{side}">Grid speed {side}<output for="{uid}-speed-{side}">{speed}%</output></label>
              <input id="{uid}-speed-{side}" aria-label="Grid speed {side}" aria-valuetext="{speed}%"
                aria-describedby="{uid}-motion-{side}" type="range" min="0" max="100" step="1"
                disabled={!adjustable} bind:value={() => speed, (value: number) => { if (adjustable) configs[side].speed = value; }} />
            </div>
          </div>
          <p class="lab-sr-only" id="{uid}-motion-{side}">{motionHint(configs[side], speed)}</p>

          {@render preview(configs[side], scene, side)}

          <form class="lab-save-row" onsubmit={event => { event.preventDefault(); save(side); }}>
            <TextField label="Favorite name {side}" placeholder={side === 'A' ? 'e.g. Soft violet' : 'e.g. Fine mesh, slow scroll'} maxlength={60} bind:value={names[side]} />
            <Button type="submit" aria-label="Save favorite {side}">Save favorite {side}</Button>
          </form>
        </section>
      {/each}
    </div>

    <section class="lab-shelf" aria-labelledby="{uid}-shelf">
      <header class="lab-shelf-heading"><div><p class="lab-eyebrow">KEEP THE GOOD PARTS</p><h2 id="{uid}-shelf">Favorites <span class="lab-count">{favorites.length}</span></h2></div><button class="lab-text-button" disabled={!favorites.length} onclick={exportFavorites}>Export JSON ↓</button></header>
      <p class="lab-feedback" role="status" aria-live="polite">{feedback}</p>
      {#if favorites.length === 0}
        <div class="lab-empty-shelf"><span class="lab-empty-mark" aria-hidden="true">＋</span><p><strong>Your shortlist starts here.</strong><br />Name a favorite above to save its scene and settings in this browser.</p></div>
      {:else}
        <div class="lab-favorites">
          {#each favorites as favorite (favorite.id)}
            <article class="lab-favorite">
              <div class="lab-favorite-swatch" data-swatch={favorite.config.accent} aria-hidden="true"></div>
              <div><h3>{favorite.name}</h3><p class="lab-favorite-scene">{scenes.find(item => item.value === favorite.scene)?.label}</p><p>{summary(favorite)}</p></div>
              <div class="lab-actions"><Button variant="secondary" aria-label="Load {favorite.name} into A" onclick={() => load(favorite, 'A')}>Load into A</Button><Button variant="secondary" aria-label="Load {favorite.name} into B" onclick={() => load(favorite, 'B')}>Load into B</Button><button class="lab-text-button lab-danger" aria-label="Remove favorite {favorite.name}" onclick={() => removeFavorite(favorite)}>Remove</button></div>
            </article>
          {/each}
        </div>
      {/if}
    </section>
  </main>
  {#if experiment}
    <main class="experiment ob-refined" data-theme={theme} aria-label={experiment.title} use:refinedHybrid>
      <div class="experiment-row">
        <div>
          <p class="lab-eyebrow">{page === '#logo' ? 'OPEN C / COLOR STUDY' : 'COMIC DESK / LOCAL SIMULATION'}</p>
          <h2>{experiment.title}</h2>
        </div>
        <Button variant="secondary" onclick={() => replay++}>Reset</Button>
      </div>
      <p class="experiment-note">{experiment.hint}</p>
      {#key replay}<experiment.study />{/key}
    </main>
  {:else if page === '#dropdown'}
    <DropdownStudio {theme} />
  {:else if page === '#interactions'}
    <InteractionStudio {theme} />
  {:else if page === '#surfaces'}
    <SurfaceStudio {theme} />
  {:else if page === '#test-bench'}
    <TestBench {theme} />
  {:else if page === '#touch'}
    <TouchStudio {theme} />
  {:else if page === '#search-compare'}
    <SearchCompareStudio {theme} />
  {:else if page === '#turn-alerts'}
    <TurnAlertsStudio {theme} />
  {:else if page === '#feedback'}
    <FeedbackStudio {theme} />
  {:else if page === '#typography'}
    <TypographyStudio {theme} />
  {:else if page === '#navigation'}
    <NavigationStudio {theme} />
  {:else if page === '#motion'}
    <MotionStudio {theme} />
  {:else if page === '#reference'}
    <ComponentReference {theme} />
  {/if}
  {#if !showcase}
    <footer class="lab-footer">A workshop, not a settings migration. Library defaults and the component guide stay unchanged.</footer>
  {/if}
</div>
