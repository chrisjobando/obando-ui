<script lang="ts">
  import Button from '../src/lib/Button.svelte';
  import Tooltip from '../src/lib/Tooltip.svelte';
  import TooltipGroup from '../src/lib/TooltipGroup.svelte';
  import { initialComics } from './model';

  const comic = initialComics[0];
  const tools = [
    { label: 'Favorite', path: 'M12 3l2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9Z' },
    { label: 'Read later', path: 'M6 3h12v18l-6-4-6 4Z' },
    { label: 'Mark as read', path: 'M4 12l5 5L20 6' },
    { label: 'Mute alerts', path: 'M3 3l18 18M9 5a6 6 0 0 1 9 5v4M6 8v5l-2 4h13M10 20h4' }
  ];
  const modes = [
    { label: 'Shared delay', delay: 0 },
    { label: 'Short pause', delay: 120 },
    { label: 'Delay every tool', delay: 500 }
  ];
  let selected = $state(tools.map(() => false));
  let warmDelay = $state(0);
</script>

<div class="experiment-options" role="group" aria-label="Hover timing">
  {#each modes as mode (mode.label)}
    <Button variant="secondary" aria-pressed={warmDelay === mode.delay} onclick={() => warmDelay = mode.delay}>
      {mode.label}
    </Button>
  {/each}
</div>

<div class="experiment-panel">
  <div class="lab-comic-row">
    <span aria-hidden="true" class="lab-comic-cover">{comic.initials}</span>
    <div><h3>{comic.title}</h3><p class="experiment-note">Issue 9 of {comic.issues}</p></div>
  </div>
  <div class="tools" role="group" aria-label="Issue tools">
    <TooltipGroup {warmDelay}>
      {#each tools as tool, i (tool.label)}
        <Tooltip label={tool.label} pressed={selected[i]} onclick={() => selected[i] = !selected[i]}>
          {#snippet content()}
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none"
              stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">
              <path d={tool.path} />
            </svg>
          {/snippet}
        </Tooltip>
      {/each}
    </TooltipGroup>
  </div>
  <p class="experiment-note">
    {#if warmDelay === 500}
      Every hover waits 500 ms.
    {:else}
      First hover: 500 ms. Switch tools within 350 ms for
      {warmDelay === 0 ? 'an immediate 80 ms fade' : `a ${warmDelay} ms pause`}.
    {/if}
    Tab or tap to show instantly. Escape dismisses.
  </p>
</div>

<style>
  .tools { display: flex; justify-content: center; gap: 6px; padding-block: 12px 48px; border-top: 1px solid var(--lab-stroke); }
</style>
