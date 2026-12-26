<script module lang="ts">
  export type PreviewMode = 'mobile' | 'tablet' | 'desktop';
</script>

<script lang="ts">
  import { choiceDrag } from './internal/choice-drag.js';
  import { segmentMotion } from './momentum.js';

  type Props = {
    mode?: PreviewMode;
    width: number;
    height: number;
    scale?: number;
  };
  let { mode = $bindable<PreviewMode>('desktop'), width, height, scale = 1 }: Props = $props();

  const choices = [
    { value: 'mobile', label: 'Mobile' },
    { value: 'tablet', label: 'Tablet' },
    { value: 'desktop', label: 'Desktop' }
  ] as const;
  const index = $derived(choices.findIndex(choice => choice.value === mode));
  const arrows: Record<string, number> = {
    ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1
  };
</script>

{#snippet face({ value, label }: (typeof choices)[number])}
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    {#if value === 'desktop'}
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8m-4-4v4" />
    {:else}
      <rect x={value === 'mobile' ? 6 : 4} y="2" width={value === 'mobile' ? 12 : 16} height="20" rx="2" />
      <path d="M12 18h.01" />
    {/if}
  </svg>
  <span class="ob-preview-label">{label}</span>
{/snippet}

<div class="ob-preview">
  <div class="ob-preview-bar">
    <strong>Local preview</strong>
    <div class="ob-segments" role="group" aria-label="View mode" data-empty={index < 0}
      style:--ob-segments={choices.length} style:--ob-selected={index} use:segmentMotion={index}
      {@attach choiceDrag}>
      {#each choices as choice, i (choice.value)}
        <button type="button" aria-label={choice.label} aria-pressed={mode === choice.value}
          onclick={() => mode = choice.value}
          onkeydown={(event) => {
            const step = arrows[event.key];
            if (!step || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            event.preventDefault();
            const next = (i + step + choices.length) % choices.length;
            mode = choices[next].value;
            event.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus();
          }}>
          {@render face(choice)}
        </button>
      {/each}
      <span class="ob-segment-ink" aria-hidden="true">
        {#each choices as choice (choice.value)}
          <span>{@render face(choice)}</span>
        {/each}
      </span>
    </div>
    <output aria-label="Preview size">
      {#if width > 0 && height > 0 && Number.isFinite(width) && Number.isFinite(height)}
        {width} × {height}{scale > 0 && scale !== 1 && Number.isFinite(scale) ? ` · ${Math.round(scale * 100)}%` : ''}
      {/if}
    </output>
  </div>
</div>
