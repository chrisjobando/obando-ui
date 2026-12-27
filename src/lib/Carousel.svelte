<script module lang="ts">
  import type { Snippet } from 'svelte';

  export type CarouselSlide = { label: string; content: Snippet };
</script>

<script lang="ts">
  import GestureCarousel from './GestureCarousel.svelte';
  import { touchPress } from './interactions.js';
  import { carouselMotion } from './momentum.js';

  type Props = {
    label: string;
    slidesLabel?: string;
    slides: readonly CarouselSlide[];
    index?: number;
  };
  const uid = $props.id();
  let { label, slidesLabel, slides, index: selected = $bindable() }: Props = $props();
  const items = $derived((slides ?? []).map((slide, id) => ({ ...slide, id })));
  const count = $derived(items.length);
  const index = $derived(selected !== undefined && Number.isFinite(selected)
    ? Math.max(0, Math.min(Math.trunc(selected), count - 1)) : 0);

  let gesture = $state<{ getPosition(): number }>();
  const position = $derived(gesture?.getPosition() ?? index);
  const first = $derived(Math.floor(position));
  const last = $derived(Math.ceil(position));

  // Keep the parent binding in range when the collection shrinks.
  $effect(() => {
    if (selected !== index) selected = index;
  });
</script>

{#if count}
  <div class="slides" id="{uid}-slide" aria-atomic="true">
    <GestureCarousel label={slidesLabel ?? `${label} slides`} slides={items} bind:index={selected} bind:this={gesture}>
      {#snippet slide(item, i)}
        <!-- Keep the committed slide and only the previews crossing the viewport. -->
        {#if i === index || i === first || i === last}
          {@render item.content()}
        {/if}
      {/snippet}
    </GestureCarousel>
  </div>
  <div class="ob-track ob-carousel" role="group" aria-label={label}
    use:carouselMotion={position} style:--ob-current={position}>
    {#each items as slide, i (slide.id)}
      <button type="button" aria-label="Slide {i + 1}: {slide.label}" aria-controls="{uid}-slide"
        aria-pressed={index === i} onclick={() => selected = i} {@attach touchPress}></button>
    {/each}
  </div>
{/if}

<style>
  /* The slide snippet supplies its own surface. */
  .slides > :global(.ob-gesture) { background: none; color: inherit; border-radius: 0; }
</style>
