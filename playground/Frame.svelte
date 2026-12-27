<script lang="ts">
  import type { Snippet } from 'svelte';
  import { on } from 'svelte/events';
  import { refinedHybrid } from '../src/lib/refined.js';

  type Variant = { id: string; label: string; note?: string };
  type Props = {
    title: string;
    question: string;
    variants: readonly Variant[];
    variant: Snippet<[Variant]>;
  };
  let { title, question, variants, variant }: Props = $props();

  const uid = $props.id();
  let replay = $state(0);

  // The host's Replay button remounts the variants. Theme and motion are set on <html> by the host.
  $effect(() => on(window, 'ob-playground-replay', () => replay++));
</script>

<!-- Markup and classes follow reference/GuideExample.svelte; reference.css styles them like a guide entry. -->
<main class="playground">
  <article class="guide-entry" aria-labelledby="{uid}-title">
    <div class="heading">
      <h1 id="{uid}-title" class="entry-title">{title}</h1>
      <span>Playground</span>
    </div>
    <p class="description">{question}</p>

    {#key replay}
      <div class="variants">
        {#each variants as item (item.id)}
          <section class="live ob-surface" aria-labelledby="{uid}-{item.id}">
            <div class="strip ob-cluster" use:refinedHybrid>
              <h3 id="{uid}-{item.id}">{item.label}</h3>
              {#if item.note}<span class="note">{item.note}</span>{/if}
            </div>
            <div class="play ob-honeycomb" use:refinedHybrid>
              <div class="example">{@render variant(item)}</div>
            </div>
          </section>
        {/each}
      </div>
    {/key}
  </article>
</main>

<style>
  /* The guide's content column, without its masthead and index. */
  .playground { max-width: 966px; margin: 0 auto; padding: var(--guide-gap) 24px 64px; }
  .variants { display: grid; gap: var(--ob-space-6); }
  .strip { min-height: 56px; flex-wrap: wrap; }
  .note { font: 500 .825rem/1.4 var(--ob-body); color: var(--ob-muted); }
  @media (max-width: 760px) {
    .playground { padding: var(--ob-space-6) 14px 48px; }
    .strip { min-height: 48px; }
  }
  /* The guide hides "Live example" on phones. Here the heading names the variant, so keep it. */
  @media (max-width: 400px) {
    .strip h3 { position: static; clip-path: none; }
  }
</style>
