<script lang="ts">
  type Props = {
    label: string;
    value?: number;
    max?: number;
    paused?: boolean;
  };

  const uid = $props.id();
  let { label, value, max = 100, paused = false }: Props = $props();
  const reading = $derived.by(() => {
    if (!Number.isFinite(max) || max <= 0) throw new RangeError('Progress max must be a positive finite number.');
    if (value === undefined) return undefined;
    if (!Number.isFinite(value)) throw new RangeError('Progress value must be finite when supplied.');
    return Math.max(0, Math.min(value, max));
  });
</script>

<div class="ob-progress" data-paused={paused} data-complete={reading === max}>
  <label for={uid}>{label}</label>
  {#if reading === undefined}
    <progress id={uid} {max}></progress>
    <span class="runner" aria-hidden="true"></span>
  {:else}
    <progress id={uid} {max} value={reading}></progress>
    <span class="fill" aria-hidden="true" style:--position="{reading / max * 100 - 100}%"></span>
  {/if}
</div>

<style>
  .ob-progress {
    position: relative;
    width: 100%;
    height: 10px;
    overflow: clip;
    border-radius: 5px;
    color: var(--ob-focus);
    background: color-mix(in srgb, var(--ob-focus) 16%, var(--ob-surface));
  }
  .ob-progress:dir(rtl) { transform: scaleX(-1); }
  .ob-progress[data-complete=true] { color: var(--ob-success); }
  label, progress {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  span {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: currentColor;
  }
  .fill {
    translate: var(--position) 0;
    transition: var(--ob-still, translate var(--ob-meter-time) var(--ob-ease));
  }
  [data-complete=false] .fill {
    @starting-style { translate: -100% 0; }
  }
  [data-paused=true] .fill { transition: none; }
  .runner {
    width: 33.333%;
    margin-right: auto;
    translate: 100% 0;
    animation: var(--ob-still, travel 1.2s ease-in-out infinite alternate);
  }
  [data-paused=true] .runner { animation-play-state: paused; }
  @keyframes travel {
    from { translate: 0 0; }
    50% { scale: 1.35 1; }
    to { translate: 200% 0; }
  }
  @media (forced-colors: active) {
    .ob-progress { outline: 1px solid CanvasText; }
    span { forced-color-adjust: none; background: Highlight; }
  }
</style>
