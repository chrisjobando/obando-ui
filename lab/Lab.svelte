<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import logo from '../brand/glasses.svg';
  import Button from '../src/lib/Button.svelte';
  import Select from '../src/lib/Select.svelte';
  import Switch from '../src/lib/Switch.svelte';
  import TextField from '../src/lib/TextField.svelte';
  import { refinedHybrid } from '../src/lib/refined';
  import ComponentReference from './ComponentReference.svelte';
  import FeedbackStudio from './FeedbackStudio.svelte';
  import InteractionStudio from './InteractionStudio.svelte';
  import Scene from './Scene.svelte';
  import SurfaceStudio from './SurfaceStudio.svelte';
  import TypographyStudio from './TypographyStudio.svelte';
  import './studies.css';
  import { backgroundMotion, caretReveal, magneticPress, selectionMotion, trackFieldFocus } from './motion';
  import {
    accents, backgrounds, compareConfigs, currentInteractions, defaults, densities, interactionModes, motionModes, parseSaved,
    refinedHybrid as refinedHybridPreset, scenes, secondaries, sides, LAB_VERSION, STORAGE_KEY, summary,
    type Config, type Favorite, type SavedLab, type SceneId, type Side, type Theme
  } from './model';

  const uid = $props.id();
  const primaryStudios = [
    { hash: '#showcase', label: 'Showcase' },
    { hash: '#feedback', label: 'Feedback' },
    { hash: '#reference', label: 'Reference' }
  ];
  const moreStudios = [
    { hash: '#styles', label: 'Style lab' },
    { hash: '#interactions', label: 'Interaction studio' },
    { hash: '#surfaces', label: 'Surface studio' },
    { hash: '#typography', label: 'Typography' }
  ];
  function currentPage() {
    const { hash } = window.location;
    return primaryStudios.some(item => item.hash === hash) || moreStudios.some(item => item.hash === hash)
      ? hash : '#styles';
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
  const morePage = $derived(moreStudios.find(item => item.hash === page)?.hash ?? '');
  let showEarlier = $state(false);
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
  let feedback = $state('Choose a scene. Change one variable, or mix a new direction.');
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

  function isCurrentInteraction(value: Config['interaction']) {
    return currentInteractions.some(item => item.value === value);
  }

  function interactionOptions(selected: Config['interaction']) {
    if (showEarlier) return interactionModes;
    if (isCurrentInteraction(selected)) return currentInteractions;
    return interactionModes.filter(item => item.value === selected || isCurrentInteraction(item.value));
  }

  const interactionHints: Record<Config['interaction'], string> = {
    original: 'Hover for a sharp shadow. Press for a deep inset.',
    offset: 'Hover for a crisp diagonal accent shadow. Press to flatten it.',
    edge: 'Hover for a hard accent edge directly below the button. Press to flatten it.',
    keycap: 'The accent edge is visible at rest, grows on hover and compresses on press.',
    magnetic: 'Buttons lift toward the pointer. Toggles and open menus stay pressed.',
    refined: 'Buttons pull gently toward the pointer with crisp accent shadows. Fields sit inset and tabs slide.',
    subtle: 'A low lift and a light press.',
    hybrid: 'Magnetic actions, quiet fields.',
    soft: 'Hover for a soft shadow that settles as you press.',
    mixed: 'Primary buttons get a soft shadow. Secondary actions only change color.',
    tint: 'Hover for a light tint. Press for a stronger tint without a shadow.',
    ring: 'Hover for an accent ring. Press for a stronger highlight.'
  };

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
  function compareInteractions() {
    configs = {
      A: { ...configs.A, interaction: 'original' },
      B: { ...configs.A, interaction: 'soft' }
    };
    feedback = 'Comparing Original in A with Soft shadow in B. Both use A’s appearance, motion and grid speed.';
  }
  function applyRefinedHybrid() {
    configs.B = { ...refinedHybridPreset };
    feedback = 'Applied Refined Hybrid to B. A, the scene and the theme are unchanged.';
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
    const nextPage = currentPage();
    if (nextPage === page) return;

    const focused = lab.querySelector(':focus');
    const dialogs = lab.querySelectorAll<HTMLDialogElement>('dialog[open]');
    dialogs.forEach(dialog => dialog.close());
    page = nextPage;

    await tick();
    if (dialogs.length || (focused && !focused.getClientRects().length)) {
      lab.querySelector<HTMLElement>('.lab-nav [aria-current="page"], .showcase-back')?.focus();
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
  {const interaction = $derived(config.interaction)}
  {const current = $derived(isCurrentInteraction(interaction))}
  {const refined = $derived(interaction === 'refined')}
  {const patternId = $derived(side ?? 'showcase')}
  <div class="lab-preview" class:ob-refined-motion={refined} data-motion={config.motion}
    data-surface={refined ? 'layered' : undefined}
    data-interaction={current ? 'magnetic' : interaction}
    data-direction={current ? interaction : undefined} data-tab-style={current ? 'segment' : undefined}
    use:magneticPress={current || interaction === 'magnetic'}
    use:trackFieldFocus={current}
    use:caretReveal={refined}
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
      {#key sceneId}<Scene scene={sceneId} {side} {refined} />{/key}
    </div>
  </div>
{/snippet}

<div class="lab" data-theme={theme} bind:this={lab}>
  {#if showcase}
    <div class="showcase-shell" bind:this={showcaseShell}>
      <header class="showcase-bar ob-refined" data-theme={theme} use:refinedHybrid>
        <h1 class="lab-sr-only">Refined Hybrid showcase</h1>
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
          {@render preview(refinedHybridPreset, showcaseScene)}
        {/key}
      </main>
    </div>
  {:else}
    <header class="lab-masthead ob-refined" data-theme={theme} use:refinedHybrid>
      <div class="lab-brand"><img src={logo} class="brand-glasses" alt="" width="72" height="30" /><div><p class="lab-eyebrow">OBANDO UI / WORKSHOP</p><h1>Design playground</h1></div></div>
      <nav class="lab-nav ob-tabs" aria-label="Playground"
        style:--ob-tab-count={primaryStudios.length + 1}
        style:--ob-active-tab={morePage ? primaryStudios.length : primaryStudios.findIndex(item => item.hash === page)}>
        {#each primaryStudios as item (item.hash)}
          <a href={item.hash} aria-current={page === item.hash ? 'page' : undefined}>{item.label}</a>
        {/each}
        <select class="lab-more ob-control" aria-label="More studios" data-active={!!morePage}
          aria-current={morePage ? 'page' : undefined}
          value={morePage} onchange={event => window.location.hash = event.currentTarget.value}>
          <option value="" disabled>More</option>
          {#each moreStudios as item (item.hash)}
            <option value={item.hash}>{item.label}</option>
          {/each}
        </select>
      </nav>
      <div class="lab-header-actions">
        {@render darkMode()}
        {#if page === '#styles' || page === '#interactions'}<Switch label="Earlier explorations" bind:checked={showEarlier} />{/if}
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
      {#if showEarlier}
        <Button variant="secondary" onclick={compareInteractions}>Compare interactions</Button>
      {/if}
      <button type="button" class="lab-text-button" aria-label="Apply Refined Hybrid to B"
        onclick={applyRefinedHybrid}>Refined Hybrid → B</button>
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
        {const interaction = $derived(configs[side].interaction)}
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
            <Select label="Interaction {side}" bind:value={configs[side].interaction} options={interactionOptions(interaction)} aria-describedby="{uid}-interaction-{side}" />
          </div>
          <p class="lab-sr-only" id="{uid}-motion-{side}">{motionHint(configs[side], speed)}</p>
          <p class="lab-sr-only" id="{uid}-interaction-{side}">{interactionHints[interaction]}</p>

          {@render preview(configs[side], scene, side)}

          <form class="lab-save-row" onsubmit={event => { event.preventDefault(); save(side); }}>
            <TextField label="Favorite name {side}" placeholder={side === 'A' ? 'e.g. Soft violet' : 'e.g. Fine mesh, quieter actions'} maxlength={60} bind:value={names[side]} />
            <Button type="submit" aria-label="Save favorite {side}">Save favorite {side}</Button>
          </form>
        </section>
      {/each}
    </div>

    <section class="lab-shelf" aria-labelledby="{uid}-shelf">
      <header class="lab-shelf-heading"><div><p class="lab-eyebrow">KEEP THE GOOD PARTS</p><h2 id="{uid}-shelf">Favorite directions <span class="lab-count">{favorites.length}</span></h2></div><button class="lab-text-button" disabled={!favorites.length} onclick={exportFavorites}>Export JSON ↓</button></header>
      <p class="lab-feedback" role="status" aria-live="polite">{feedback}</p>
      {#if favorites.length === 0}
        <div class="lab-empty-shelf"><span class="lab-empty-mark" aria-hidden="true">＋</span><p><strong>Your shortlist starts here.</strong><br />Name a direction above to save its scene and appearance. Everything stays in this browser.</p></div>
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
  {#if page === '#interactions'}
    <InteractionStudio {theme} {showEarlier} />
  {:else if page === '#surfaces'}
    <SurfaceStudio {theme} />
  {:else if page === '#feedback'}
    <FeedbackStudio {theme} />
  {:else if page === '#typography'}
    <TypographyStudio {theme} />
  {:else if page === '#reference'}
    <ComponentReference {theme} />
  {/if}
  {#if !showcase}
    <footer class="lab-footer">A workshop, not a settings migration. Library defaults and the component guide stay unchanged.</footer>
  {/if}
</div>
