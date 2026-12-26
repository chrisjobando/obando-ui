<script lang="ts">
  import type { Snippet } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import BottomNav from '../src/lib/BottomNav.svelte';
  import Carousel from '../src/lib/Carousel.svelte';
  import GestureCarousel from '../src/lib/GestureCarousel.svelte';
  import RadioGroup from '../src/lib/RadioGroup.svelte';
  import Switch from '../src/lib/Switch.svelte';
  import TopNav from '../src/lib/TopNav.svelte';
  import { motionPreference } from '../src/lib/internal/motion';
  import type { NavigationItem } from '../src/lib/navigation';
  import { initialComics, readingViews } from './model';
  import { followSwipe, swipeSwatch, type SwipeLine } from './motion';

  let { kind, weighted = false }: { kind?: 'bottom-nav' | 'carousel'; weighted?: boolean } = $props();
  const uid = $props.id();
  const [orbit, paper, signal, orchard] = initialComics;
  const pages = [
    {
      id: `${uid}-books`,
      rows: [
        { book: orbit, title: orbit.title, detail: `Issue 9 of ${orbit.issues} · Page 12` },
        { book: orchard, title: orchard.title, detail: `Issue 4 of ${orchard.issues} · Page 6` }
      ]
    },
    {
      id: `${uid}-lists`,
      rows: [
        { book: paper, title: 'Weekend reads', detail: `${paper.title} and 3 more` },
        { book: signal, title: 'Read again', detail: `${signal.title} and 2 more` }
      ]
    },
    {
      id: `${uid}-notes`,
      rows: [
        { book: orchard, title: `${orchard.title} #3`, detail: 'Look for the gate on page 8.' },
        { book: orbit, title: `${orbit.title} #8`, detail: 'Two moons in the last panel.' }
      ]
    }
  ].map((page, i) => ({ ...page, label: readingViews[i].label, href: `#${page.id}` }));
  const bottomLinks = readingViews.map((view, i) => ({ ...view, href: pages[i].href }));
  const slides = [books, lists, notes].map((content, i) => ({ label: pages[i].label, content }));

  const motion = new MediaQuery(motionPreference);
  const shapes: Record<SwipeLine, { label: string; content: Snippet; hint: string }> = {
    plain: { label: 'Plain', content: plain, hint: 'A straight line follows your swipe.' },
    taper: { label: 'Taper', content: taper, hint: 'The tip thickens, just like on hover.' },
    full: { label: 'Full', content: full, hint: '40% more ink at the midpoint.' },
    trail: { label: 'Trail', content: trail, hint: 'Full weight with a longer tail.' }
  };
  const options = Object.entries(shapes).map(([value, { label, content }]) => ({ value, label, content }));

  let index = $state(0);
  let live = $state(true);
  let choice = $state<SwipeLine>('full');
  const selectedShape = $derived(live && motion.current ? choice : 'plain');
  const treatment = $derived(kind ? (weighted ? 'full' : 'plain') : selectedShape);

  function navigate(item: NavigationItem, event: MouseEvent) {
    event.preventDefault();
    index = pages.findIndex(page => page.href === item.href);
  }
</script>

{#snippet rows(page: (typeof pages)[number])}
  <ul id={page.id}>
    {#each page.rows as { book, title, detail } (book.id)}
      <li class="lab-comic-row">
        <span class="lab-comic-cover" aria-hidden="true">{book.initials}</span>
        <div><strong>{title}</strong><small>{detail}</small></div>
      </li>
    {/each}
  </ul>
{/snippet}

{#snippet view(i: number)}
  <div class="view ob-stack">
    {@render rows(pages[i])}
    <p class="study-status">{pages[i].label} · {i + 1} of {pages.length}</p>
  </div>
{/snippet}
{#snippet books()}{@render view(0)}{/snippet}
{#snippet lists()}{@render view(1)}{/snippet}
{#snippet notes()}{@render view(2)}{/snippet}

{#snippet swatch(shape: SwipeLine)}
  <span class="shape">
    {shapes[shape].label}
    <span class="stroke" aria-hidden="true" style:clip-path={swipeSwatch(shape)}></span>
  </span>
{/snippet}
{#snippet plain()}{@render swatch('plain')}{/snippet}
{#snippet taper()}{@render swatch('taper')}{/snippet}
{#snippet full()}{@render swatch('full')}{/snippet}
{#snippet trail()}{@render swatch('trail')}{/snippet}

{#if !kind}
  <div class="heading">
    <h3>Swipe navigation</h3>
    <Switch label="Live underline" aria-describedby="{uid}-mode" bind:checked={live} />
  </div>
  <p class="hint">Drag the list, hold halfway, then reverse. Or use the arrow keys.</p>

  <div class="shapes">
    <RadioGroup label="Line shape" name="{uid}-shape" segmented {options} disabled={!live || !motion.current}
      aria-describedby="{uid}-mode" bind:value={() => selectedShape, (value: SwipeLine) => choice = value} />
    <p class="hint" id="{uid}-mode" role="status">
      {#if !live}
        The line waits for selection.
      {:else if !motion.current}
        Your display settings keep it straight.
      {:else}
        {shapes[selectedShape].hint}
      {/if}
    </p>
  </div>
{/if}

<div class="desk ob-stack" {@attach live && kind !== 'carousel' ? desk => followSwipe(desk, treatment) : undefined}>
  <!-- Only the gesture strip drives travel; don't layer the controls' own animations on top. -->
  {#if !kind}
    <div class="rail" data-ob-motion="off">
      <TopNav label="Comic Desk" items={pages} current={pages[index].href} onNavigate={navigate} />
    </div>
  {/if}
  {#if kind === 'carousel'}
    <div data-ob-weight={weighted ? undefined : 'off'}>
      <Carousel slidesLabel="Comic Desk pages" label="Choose a view" {slides} bind:index />
    </div>
  {:else}
    <GestureCarousel label="Comic Desk pages" slides={pages} slide={rows} bind:index />
  {/if}
  {#if kind === 'bottom-nav'}
    <div class="rail bottom" data-ob-motion="off">
      <BottomNav label="Comic Desk" items={bottomLinks} current={pages[index].href} onNavigate={navigate} />
    </div>
  {/if}
</div>

<style>
  .heading {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    column-gap: var(--ob-gap);
  }
  .hint, small { color: var(--ob-muted); font-size: .875rem; }
  .shapes { display: grid; gap: var(--ob-space-2); margin-block-start: var(--ob-gap); }
  .shapes :global(.ob-segments) { display: grid; }
  .shapes :global(.ob-segments > label), .shapes :global(.ob-segment-ink > span) {
    min-height: 48px;
    padding-inline: var(--ob-space-1);
  }
  .shape { display: grid; justify-items: center; white-space: nowrap; }
  .stroke { width: 48px; height: 15px; background: currentColor; }
  .stroke:dir(rtl) { transform: scaleX(-1); }
  .desk { grid-template-columns: minmax(0, 1fr); }
  .shapes + .desk { margin-block-start: var(--ob-gap); }
  .rail { overflow-x: clip; }
  .rail:not(.bottom) { border-block-end: 1px solid var(--ob-surface-line); }
  .rail :global(.ob-links) { max-width: none; }
  .rail :global(nav::after) {
    background: var(--ob-focus);
    /* One equal nav slot opposite the strip's travel, including in RTL. */
    transform: translateX(calc(-1 * var(--ob-gesture-step, -100%) * var(--swipe-position, var(--ob-current))));
  }
  .rail :global(nav[data-swipe-shape]::after) { clip-path: var(--swipe-clip); }
  .view ul { background: var(--ob-bg); border-radius: var(--ob-space-3); }
  .view .study-status { text-align: center; }
  ul { list-style: none; margin: 0; padding: 0 var(--ob-gap); }
  li { padding-block: var(--ob-gap); }
  li + li { border-block-start: 1px solid var(--ob-surface-line); }
  @media (forced-colors: active) {
    .stroke { forced-color-adjust: none; color: GrayText; }
    .rail :global(nav::after) { forced-color-adjust: none; background: Highlight; }
  }
</style>
