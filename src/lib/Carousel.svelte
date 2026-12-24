<script lang="ts">
  import type { Snippet } from 'svelte';
  import { tabMotion } from './momentum.js';

  type Props = {
    label: string;
    slides: readonly { label: string; content: Snippet }[];
    index?: number;
  };
  const uid = $props.id();
  let { label, slides, index: selected = $bindable() }: Props = $props();
  const count = $derived(slides?.length ?? 0);
  const index = $derived(selected !== undefined && Number.isFinite(selected)
    ? Math.max(0, Math.min(Math.trunc(selected), count - 1)) : 0);

  // Keep the parent binding in range when the collection shrinks.
  $effect(() => {
    if (selected !== index) selected = index;
  });
</script>

{#if count}
  <div id="{uid}-slide" aria-live="polite" aria-atomic="true">
    {@render slides[index].content()}
  </div>
  <div class="ob-track ob-carousel" role="group" aria-label={label}
    use:tabMotion={index} style:--ob-current={index}>
    {#each slides as slide, i (i)}
      <button type="button" aria-label="Slide {i + 1}: {slide.label}" aria-controls="{uid}-slide"
        aria-pressed={index === i} onclick={() => selected = i}></button>
    {/each}
  </div>
{/if}
