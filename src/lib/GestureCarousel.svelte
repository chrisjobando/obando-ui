<script lang="ts" generics="Slide extends { id: string | number; label: string }">
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';

  type Props = {
    label: string;
    slides: readonly Slide[];
    slide: Snippet<[Slide, number]>;
    index?: number;
    momentum?: boolean;
    resistance?: boolean;
    /** Use slider semantics only for presentational slides without interactive descendants. */
    role?: 'group' | 'slider';
  };
  let {
    label, slides, slide, index: selected = $bindable(), momentum = true, resistance = true, role = 'group'
  }: Props = $props();
  const count = $derived(slides.length);
  const clamp = (value: number) => Math.max(0, Math.min(value, count - 1));
  const index = $derived(selected !== undefined && Number.isFinite(selected) ? clamp(Math.trunc(selected)) : 0);
  const slider = $derived(role === 'slider');

  let target = untrack(() => index);
  let position = $state(target);
  let size = untrack(() => count);
  let frame = 0;
  let drag: { host: HTMLDivElement; id: number; origin: number; step: number; start: number } | undefined;
  let samples: { x: number; time: number }[] = [];

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (drag?.host.hasPointerCapture(drag.id)) drag.host.releasePointerCapture(drag.id);
    drag = undefined;
  }

  function settle(next: number, velocity = 0) {
    stop();
    target = clamp(next);
    if (selected !== target) selected = target;
    const offset = position - target;
    if (!offset && !velocity) return;
    const start = performance.now();
    // Critically damped spring, in slides per second, from the live drag position.
    function step(now: number) {
      const t = Math.max(0, now - start) / 1000;
      if (prefersReducedMotion.current || t >= 0.55) {
        position = target;
        frame = 0;
        return;
      }
      const value = target + (offset + (velocity + 18 * offset) * t) * Math.exp(-18 * t);
      position = resistance ? value : clamp(value);
      frame = requestAnimationFrame(step);
    }
    step(start);
  }

  // Sync the imperative animation with external controls, not with its own frame updates.
  function syncTrack() {
    const next = index;
    if (selected !== next) selected = next;
    if (size !== count) {
      // The old drag or spring can point past the end of the resized strip.
      stop();
      size = count;
      target = next;
      position = next;
    } else if (target !== next) {
      untrack(() => settle(next));
    }
  }

  $effect(syncTrack);
  onDestroy(stop);

  function begin(event: PointerEvent & { currentTarget: HTMLDivElement }) {
    const host = event.currentTarget;
    if (event.defaultPrevented || event.button !== 0 || !event.isPrimary || drag || !host.clientWidth) return;
    if (event.target instanceof Element) {
      const control = event.target.closest('a, button, input, select, textarea, label, summary, [contenteditable], [tabindex], [role=button], [role=link]');
      if (control && control !== host) return;
    }
    stop();
    host.setPointerCapture(event.pointerId);
    const step = host.matches(':dir(rtl)') ? -host.clientWidth : host.clientWidth;
    drag = { host, id: event.pointerId, origin: event.clientX, step, start: position };
    samples = [{ x: event.clientX, time: event.timeStamp }];
  }

  function move(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return;
    samples = samples.filter(sample => event.timeStamp - sample.time <= 100);
    samples.push({ x: event.clientX, time: event.timeStamp });
    const raw = drag.start + (drag.origin - event.clientX) / drag.step;
    const excess = raw - clamp(raw);
    position = clamp(raw) + (resistance ? excess / (3 + 4 * Math.abs(excess)) : 0);
  }

  function release(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return;
    move(event);
    const elapsed = event.timeStamp - samples[0].time;
    const speed = (samples[0].x - event.clientX) * 1000 / (drag.step * Math.max(16, elapsed));
    const velocity = momentum && position === clamp(position) ? Math.max(-5, Math.min(speed, 5)) : 0;
    settle(Math.round(position + velocity * 0.14), velocity);
  }

  function cancel(event: PointerEvent) {
    if (event.pointerId === drag?.id) settle(index);
  }

  function navigate(event: KeyboardEvent & { currentTarget: HTMLDivElement }) {
    if (event.target !== event.currentTarget || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowRight': {
        const forward = (event.key === 'ArrowRight') !== event.currentTarget.matches(':dir(rtl)');
        settle(index + (forward ? 1 : -1));
        break;
      }
      case 'ArrowDown': settle(index - 1); break;
      case 'ArrowUp': settle(index + 1); break;
      case 'Home': settle(0); break;
      case 'End': settle(count - 1); break;
      case 'Escape': settle(index); break;
      default: return;
    }
    event.preventDefault();
  }
</script>

{#if count}
  <!-- The viewport handles keyboard navigation in both modes; group preserves slide controls. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="ob-gesture" {role} tabindex="0" aria-label={label}
    aria-roledescription={slider ? undefined : 'carousel'}
    aria-valuemin={slider ? 1 : undefined} aria-valuemax={slider ? count : undefined}
    aria-valuenow={slider ? index + 1 : undefined} aria-valuetext={slider ? slides[index].label : undefined}
    onpointerdown={begin} onpointermove={move} onpointerup={release}
    ondragstart={event => { if (drag) event.preventDefault(); }}
    onpointercancel={cancel} onlostpointercapture={cancel} onkeydown={navigate}>
    <div class="ob-gesture-strip" style:--position={position} aria-live={slider ? undefined : 'polite'}>
      {#each slides as item, i (item.id)}
        <div class="ob-gesture-slide" inert={i !== index} role={slider ? undefined : 'group'}
          aria-roledescription={slider ? undefined : 'slide'} aria-label={slider ? undefined : `${i + 1} of ${count}: ${item.label}`}>
          {@render slide(item, i)}
        </div>
      {/each}
    </div>
  </div>
{/if}

<style>
  .ob-gesture {
    min-width: 0; overflow: clip; touch-action: pan-y pinch-zoom; cursor: grab; user-select: none;
    background: var(--ob-bg); color: var(--ob-text); border-radius: var(--ob-space-3);
  }
  .ob-gesture:focus-visible { outline: 2px solid var(--ob-focus); outline-offset: 3px; }
  .ob-gesture:active { cursor: grabbing; }
  /* Inherit the nearest explicit direction; some builds rewrite :dir() as a language check. */
  :global([dir="rtl"]) { --ob-gesture-step: 100%; }
  :global([dir="ltr"]) { --ob-gesture-step: -100%; }
  .ob-gesture-strip {
    display: flex;
    transform: translateX(calc(var(--ob-gesture-step, -100%) * var(--position)));
  }
  .ob-gesture-slide { flex: 0 0 100%; min-width: 0; overflow-wrap: anywhere; }
</style>
