<script module lang="ts">
  import type { Snippet } from 'svelte';

  export type AccordionItem = { id: string; label: string; summary?: Snippet; content: Snippet };
</script>

<script lang="ts">
  import { touchPress } from './interactions.js';

  type Props = {
    items: readonly AccordionItem[];
    open?: string;
  };
  const uid = $props.id();
  let { items, open = $bindable() }: Props = $props();
</script>

<div class="ob-accordion">
  {#each items as item, i (item.id)}
    {@const expanded = open === item.id}
    <button type="button" id="{uid}-trigger-{i}" aria-expanded={expanded}
      aria-label={item.summary ? item.label : undefined} aria-controls="{uid}-panel-{i}"
      onclick={() => open = expanded ? undefined : item.id} {@attach touchPress}>
      {#if item.summary}
        <span class="ob-summary">{@render item.summary()}</span>
      {:else}
        {item.label}
      {/if}
      <span class="ob-chevron" aria-hidden="true"></span>
    </button>
    <div class="ob-fold" data-open={expanded} inert={!expanded} aria-hidden={!expanded}>
      <div class="ob-clip">
        <div role="region" id="{uid}-panel-{i}" aria-labelledby="{uid}-trigger-{i}">
          {@render item.content()}
        </div>
      </div>
    </div>
  {/each}
</div>
