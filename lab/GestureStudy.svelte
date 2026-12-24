<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion';
  import Button from '../src/lib/Button.svelte';
  import GestureCarousel from '../src/lib/GestureCarousel.svelte';
  import Switch from '../src/lib/Switch.svelte';
  import { initialComics as comics } from './model';

  const slides = comics.map(comic => ({ ...comic, label: comic.title }));
  let momentum = $state(true);
  let resistance = $state(true);
  let index = $state(0);
</script>

<div class="experiment-row">
  <Switch label="Release velocity" bind:checked={momentum} />
  <Switch label="Edge resistance" bind:checked={resistance} />
</div>
<div class="experiment-panel">
  <GestureCarousel label="Series" role="slider" {slides} bind:index {momentum} {resistance}>
    {#snippet slide(comic, i)}
      <div class="cover-wrap">
        <div class="cover" data-index={i}>
          <span>{comic.publisher}</span>
          <strong>{comic.title}</strong>
          <span>{comic.year} / {comic.issues} issues</span>
        </div>
      </div>
    {/snippet}
  </GestureCarousel>
  <div class="experiment-row">
    <Button variant="secondary" disabled={index === 0} onclick={() => index--}>Previous</Button>
    <p role="status">{index + 1} / {comics.length} · {comics[index].title}</p>
    <Button variant="secondary" disabled={index === comics.length - 1} onclick={() => index++}>Next</Button>
  </div>
  <p class="experiment-note">
    {momentum ? 'A flick carries into the next cover.' : 'Release snaps to the nearest cover.'}
    {resistance ? 'Edges give under pressure.' : 'Edges stop at the boundary.'}
    {prefersReducedMotion.current ? 'Reduced motion: covers settle instantly.' : 'Use the arrow keys to step through covers.'}
  </p>
</div>

<style>
  .cover-wrap { display: grid; justify-items: center; padding: 22px 0; }
  .cover {
    display: grid; align-content: space-between; width: min(78%, 13rem); aspect-ratio: 3 / 4;
    padding: 16px; font: 600 12px var(--ob-body); color: #20172e; background-color: var(--ob-accent);
    background-image: repeating-radial-gradient(circle at 85% 100%, transparent 0 13px, rgb(32 23 46 / 16%) 13px 14px);
    border-radius: 3px 9px 9px 3px; box-shadow: var(--lab-menu-shadow);
  }
  .cover[data-index="1"] { background-color: #f0d496; }
  .cover[data-index="2"] { background-color: #b5deca; }
  .cover[data-index="3"] { background-color: #b5d4fb; }
  .cover strong { font: 650 clamp(26px, 5vw, 38px)/1 var(--ob-heading); }
  @media (max-width: 480px) {
    .experiment-row p { order: -1; width: 100%; text-align: center; }
  }
</style>
