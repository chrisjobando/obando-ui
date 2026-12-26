<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity';
  import BottomNav from '../src/lib/BottomNav.svelte';
  import Button from '../src/lib/Button.svelte';
  import Carousel from '../src/lib/Carousel.svelte';
  import Stepper from '../src/lib/Stepper.svelte';
  import Switch from '../src/lib/Switch.svelte';
  import TopNav from '../src/lib/TopNav.svelte';
  import { motionPreference } from '../src/lib/internal/motion';
  import type { NavigationItem } from '../src/lib/navigation';
  import { previousMotion } from './fluid';
  import { initialComics, readingViews } from './model';

  let { marker, label }: { marker: 'underline' | 'bottom-nav' | 'dot' | 'pulse'; label: string } = $props();
  const uid = $props.id();
  const motion = new MediaQuery(motionPreference);
  const samples = [
    { id: 'previous', name: 'Previous' },
    { id: 'fluid', name: 'Pulled' }
  ];
  const bottomLinks = readingViews.map((view, i) => ({ ...view, href: `#${uid}-view-${i}` }));
  const topLinks = bottomLinks.map(({ label, href }) => ({ label, href }));
  const [orbit, paper, signal] = initialComics;
  const slides = [
    { label: orbit.title, content: orbitSlide },
    { label: paper.title, content: paperSlide },
    { label: signal.title, content: signalSlide }
  ];
  const steps = ['Recap', 'Read', 'Discuss'];

  let index = $state(0);
  const current = $derived(topLinks[index].href);
  let slow = $state(false);
  const slowMotion = $derived(marker !== 'dot' && slow && motion.current);

  function onNavigate(item: NavigationItem, event: MouseEvent) {
    event.preventDefault();
    index = topLinks.findIndex(link => link.href === item.href);
  }
</script>

{#snippet orbitSlide()}<p class="ob-caption">{orbit.title}</p>{/snippet}
{#snippet paperSlide()}<p class="ob-caption">{paper.title}</p>{/snippet}
{#snippet signalSlide()}<p class="ob-caption">{signal.title}</p>{/snippet}

<div class="ob-stack">
  <div class="heading ob-cluster">
    <h3>{label}</h3>
    <div class="ob-cluster">
      <Button variant="secondary" onclick={() => index = (index + 1) % readingViews.length}>Play both</Button>
      {#if marker !== 'dot'}
        <Switch label="Slow motion" disabled={!motion.current}
          bind:checked={() => slowMotion, (value: boolean) => slow = value} />
      {/if}
    </div>
  </div>
  <p class="study-status">
    {#if marker === 'dot'}
      Drag Pulled halfway and hold, or choose a dot to move both.
    {:else if marker === 'pulse'}
      Go from Recap to Discuss and back.
    {:else}
      Choose Notes, then Books before the line lands.
    {/if}
  </p>
  {#if !motion.current}
    <p class="study-status" role="status">Your display settings turn off the extra motion.</p>
  {/if}

  <div class="fluid-pair" data-slow={slowMotion}>
    {#each samples as { id, name } (id)}
      <div role="group" aria-labelledby="{uid}-{id}" data-sample={id}
        data-ob-weight={id === 'previous' && marker === 'dot' ? 'off' : undefined}
        {@attach id === 'previous' && previousMotion}>
        <h4 id="{uid}-{id}">{name}</h4>
        {#if marker === 'underline'}
          <TopNav label="{name} reading views" items={topLinks} {current} {onNavigate} />
        {:else if marker === 'bottom-nav'}
          <BottomNav label="{name} reading views" items={bottomLinks} {current} {onNavigate} />
        {:else if marker === 'dot'}
          <Carousel label="Choose a book" slidesLabel="Books" {slides} bind:index />
        {:else}
          <Stepper label="Book club" {steps} bind:index />
        {/if}
      </div>
    {/each}
  </div>
</div>

<style>
  .ob-stack, .fluid-pair { grid-template-columns: minmax(0, 1fr); }
  .heading { justify-content: space-between; row-gap: var(--ob-space-1); }
  .fluid-pair { display: grid; gap: var(--ob-space-5); }
  .fluid-pair[data-slow=true] { --ob-momentum: 4; --ob-tab-time: 760ms; }
  .fluid-pair h4 { margin-block-end: var(--ob-gap); }
  .fluid-pair :global(.ob-links) { max-width: none; }
  .ob-caption { padding-block: var(--ob-gap); }
</style>
