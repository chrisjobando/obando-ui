<script lang="ts">
  import type { Snippet } from 'svelte';
  import FeedbackCaption from './FeedbackCaption.svelte';

  type Props = {
    /** Loading message without the decorative ellipsis. */
    label: string;
    /** Optional completion announcement for the same live region. */
    loadedLabel?: string;
    loading?: boolean;
    variant?: 'message' | 'rows';
    animation?: 'dots' | 'spinner' | 'shimmer';
    /** Positive number of rows to reserve while loading, in either variant. */
    rows?: number;
    children?: Snippet;
  };

  let {
    label, loadedLabel = '', loading = true, variant = 'message', animation = 'dots', rows = 4, children
  }: Props = $props();

  const rowDelays = $derived.by(() => {
    if (!Number.isSafeInteger(rows) || rows < 1) throw new RangeError('Skeleton rows must be a positive integer.');
    return loading ? Array.from({ length: rows }, (_, i) => i * 65) : undefined;
  });
</script>

<div class="ob-skeleton">
  <span role="status">{loading ? label : loadedLabel}</span>
  <div class="content" aria-busy={loading}>
    {#if rowDelays}
      <div class="rows" aria-hidden="true" data-active={variant === 'rows'}>
        {#each rowDelays as delay (delay)}
          <div class="row" style:--offset="{delay}ms">
            <div class="lines">
              <div class="title"><span class="bone"></span></div>
              <div class="detail"><span class="bone"></span></div>
            </div>
            <div class="meta"><span class="bone"></span></div>
          </div>
        {/each}
      </div>
      {#if variant === 'message'}
        <div class="message" aria-hidden="true">
          {#if animation === 'dots'}
            <span class="dots">{label}<span>.</span><span>.</span><span>.</span></span>
          {:else if animation === 'spinner'}
            <FeedbackCaption phase="sending" effect="spinner" label="{label}…" />
          {:else}
            <span class="text-shimmer">{label}…</span>
          {/if}
        </div>
      {/if}
    {:else if children}
      <div class="results">{@render children()}</div>
    {/if}
  </div>
</div>

<style>
  .ob-skeleton { position: relative; min-inline-size: 0; }
  [role=status] {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* Both treatments reserve the same space. Only the real content sizes the loaded state. */
  .content { display: grid; grid-template-columns: minmax(0, 1fr); }
  .content > * { grid-area: 1 / 1; min-inline-size: 0; }
  .results, .rows { transition: var(--ob-still, opacity var(--ob-tab-time) var(--ob-ease)); }
  .results, .rows[data-active=true] {
    opacity: 1;
    @starting-style { opacity: 0; }
  }

  .message {
    place-self: center;
    text-align: center;
    overflow-wrap: anywhere;
    font: 550 1rem/1.45 var(--ob-body);
    color: var(--ob-text);
  }
  .message :global(.ob-feedback-caption) { position: relative; margin-inline: var(--ob-space-6); }
  .message :global(.ob-feedback-spinner) {
    box-sizing: border-box;
    position: absolute;
    inset-inline-end: calc(100% + var(--ob-space-2));
    color: var(--ob-focus);
  }
  .dots span { animation: var(--ob-still, breathe 1.2s ease-in-out infinite); }
  .dots span:nth-child(2) { animation-delay: 140ms; }
  .dots span:nth-child(3) { animation-delay: 280ms; }
  @keyframes breathe {
    0%, 70%, 100% { opacity: .25; }
    35% { opacity: 1; }
  }
  @media (prefers-reduced-motion: no-preference) and (forced-colors: none) {
    @supports (background-clip: text) {
      .text-shimmer:not(:global([data-ob-motion=off] *)) {
        background: linear-gradient(105deg, var(--ob-muted) 38%, var(--ob-focus) 46%,
          var(--ob-text) 50%, var(--ob-focus) 54%, var(--ob-muted) 62%) 100% 0 / 300% 100%;
        background-clip: text;
        color: transparent;
        animation: var(--ob-still, sheen 1.8s ease-in-out infinite);
      }
    }
  }
  @keyframes sheen { 80%, 100% { background-position: 0 0; } }

  /* Match embedded List's title, detail, and trailing meta without needing its items. */
  .rows {
    container-type: inline-size;
    pointer-events: none;
    opacity: 0;
    font: 400 .875rem/1.4 var(--ob-body);
  }
  .row, .lines { display: flex; flex-direction: column; gap: var(--ob-space-1); min-inline-size: 0; }
  .row { padding-block: var(--ob-space-3); }
  .row + .row { border-block-start: 1px solid var(--ob-surface-line); }
  .row:first-child { padding-block-start: 0; }
  .row:last-child { padding-block-end: 0; }
  .lines > div, .meta { display: flex; align-items: center; block-size: calc(.875rem * 1.4); }
  .lines .title { block-size: 1.3rem; font-size: 1rem; }
  .meta { inline-size: 4rem; max-inline-size: 100%; }
  @container (width >= 21rem) {
    .row { flex-direction: row; align-items: center; gap: var(--ob-space-4); padding-block: var(--ob-space-4); }
    .meta { flex: none; margin-inline-start: auto; max-inline-size: 40%; }
  }
  .bone {
    position: relative;
    display: block;
    inline-size: 100%;
    max-inline-size: 100%;
    block-size: .625rem;
    overflow: clip;
    border-radius: var(--ob-space-1);
    background: color-mix(in srgb, var(--ob-muted) 17%, var(--ob-surface));
  }
  .title .bone {
    inline-size: 14ch;
    block-size: .875rem;
    background: color-mix(in srgb, var(--ob-muted) 29%, var(--ob-surface));
  }
  .detail .bone { inline-size: 15ch; }
  .row:nth-child(4n+2) .title .bone { inline-size: 10ch; }
  .row:nth-child(4n+2) .detail .bone { inline-size: 18ch; }
  .row:nth-child(4n) .title .bone { inline-size: 13ch; }
  .row:nth-child(4n) .detail .bone { inline-size: 11ch; }
  .rows[data-active=true] .bone::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(105deg, transparent 10%, var(--ob-surface) 50%, transparent 90%);
    opacity: .75;
    transform: translateX(-110%);
    animation: var(--ob-still, shimmer 1.6s var(--offset) ease-in-out infinite);
  }
  @keyframes shimmer {
    75%, 100% { transform: translateX(110%); }
  }
  @media (forced-colors: active) {
    .bone, .title .bone { forced-color-adjust: none; background: GrayText; }
  }
</style>
