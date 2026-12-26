<script lang="ts" generics="Slide extends { id: string | number; label: string }">
  import { tick, untrack, type Snippet } from 'svelte';
  import { gestureInput } from './internal/gesture.js';
  import { motionEnabled, watchMotion } from './internal/motion.js';

  type Props = {
    label: string;
    slides: readonly Slide[];
    slide: Snippet<[Slide, number]>;
    index?: number;
    orientation?: 'horizontal' | 'vertical';
    /** Use the document as the scroll surface for a full-page vertical carousel. */
    pageScroll?: boolean;
    momentum?: boolean;
    resistance?: boolean;
    /** Use slider semantics only for presentational slides without interactive descendants. */
    role?: 'group' | 'slider';
  };
  let {
    label, slides, slide, index: selected = $bindable(), orientation = 'horizontal', pageScroll = false,
    momentum = true, resistance = true, role = 'group'
  }: Props = $props();
  const count = $derived(slides.length);
  const clamp = (value: number) => Math.max(0, Math.min(value, count - 1));
  const index = $derived(selected !== undefined && Number.isFinite(selected) ? clamp(Math.trunc(selected)) : 0);
  const slider = $derived(role === 'slider');
  const vertical = $derived(orientation === 'vertical');
  const page = $derived(vertical && pageScroll);

  let target = untrack(() => index);
  let position = $state(target);
  let partner = $state<number>();
  let size = untrack(() => count);
  let axis = untrack(() => orientation);
  let frame: number | undefined;
  let revision = 0;
  let speed = 0;
  let sampledAt = 0;
  let viewport: HTMLDivElement | undefined;
  let resetInput: (() => void) | undefined;

  /** Read the strip's fractional position without changing its destination. */
  export function getPosition() {
    return position;
  }

  const visible = $derived.by(() => {
    if (!vertical) return slides.map((item, i) => ({ item, i }));
    if (!count) return [];
    const current = { item: slides[index], i: index };
    if (partner === undefined || partner === index || partner >= count) return [current];
    // Keep both nodes in document order as the preview becomes the selected slide.
    const other = { item: slides[partner], i: partner };
    return partner < index ? [other, current] : [current, other];
  });

  function stopSpring() {
    revision++;
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    speed = 0;
  }

  function finish() {
    stopSpring();
    position = target;
    partner = undefined;
  }

  function resizePage() {
    // The original reading line is no longer at the same offset after reflow.
    resetInput?.();
    finish();
  }

  function pageAnchor(host: HTMLElement, previous: number) {
    const strip = host.firstElementChild!;
    const current = strip.querySelector(':scope > :not([inert])')!;
    const bounds = current.getBoundingClientRect();
    // On a rapid third selection, retain the page the reader can actually see.
    if (partner !== undefined && partner !== target) {
      const middle = (host.getBoundingClientRect().top + scrollY + innerHeight) / 2;
      const other = strip.querySelector(':scope > [inert]');
      if (other && (bounds.top > middle || bounds.bottom < middle)) {
        return { node: other, top: other.getBoundingClientRect().top, i: partner };
      }
    }
    return { node: current, top: bounds.top, i: previous };
  }

  async function settle(next: number, velocity = speed) {
    const start = frame === undefined ? performance.now() : sampledAt;
    resetInput?.();
    stopSpring();
    const previous = target;
    target = clamp(next);
    const distance = target - previous;
    const host = viewport;
    const animate = host && count > 1 && motionEnabled(host);
    const anchor = animate && page && distance ? pageAnchor(host, previous) : undefined;
    if (page && distance && scrollY) window.scrollTo({ top: 0, behavior: 'instant' });
    if (selected !== target) selected = target;
    if (!animate) {
      finish();
      return;
    }
    if (anchor) {
      // Keep the same line under the pointer while the new page takes over
      // document flow. Measure both full pages once, not on each spring frame.
      const change = revision;
      partner = anchor.i;
      position = target;
      await tick();
      if (change !== revision) return;
      if (!anchor.node.isConnected || !innerHeight) return finish();
      position = target + (anchor.node.getBoundingClientRect().top - anchor.top) / innerHeight;
    } else if (vertical && distance) {
      // A second jump in the same direction retargets the incoming slot.
      // Reversals and drag releases keep the fraction already covered.
      const direction = Math.sign(distance);
      const progress = (position - previous) * direction;
      if (partner !== undefined && progress < 0) {
        position = target + (position - previous);
      } else {
        position = target - direction * (1 - Math.max(0, progress));
        partner = previous;
      }
    }
    const offset = position - target;
    if (!offset && (vertical || !velocity)) {
      finish();
      return;
    }
    const distant = vertical && Math.abs(distance) > 1;
    const scale = page ? Math.min(1.6, Math.sqrt(Math.max(1, Math.abs(offset)))) : 1;
    const frequency = (distant ? 15 : 18) / scale;
    const slope = velocity + frequency * offset;
    sampledAt = start;
    speed = velocity;
    // Velocity is in slides per second, or viewport heights per second for pages.
    function step(now: number) {
      const t = Math.max(0, now - start) / 1000;
      if (!viewport || !motionEnabled(viewport) || t >= (distant ? 0.66 : 0.55) * scale) {
        finish();
        return;
      }
      const decay = Math.exp(-frequency * t);
      const delta = (offset + slope * t) * decay;
      // A fast release must not overshoot into an unmounted third slide.
      if (vertical && delta * offset <= 0) {
        finish();
        return;
      }
      // Retarget the next spring from the velocity of the last painted frame.
      sampledAt = now;
      speed = (velocity - frequency * slope * t) * decay;
      const value = target + (vertical && !page ? Math.max(-1, Math.min(1, delta)) : delta);
      position = page || resistance ? value : clamp(value);
      frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
  }

  // Retain the outgoing keyed node before a bound selection changes the DOM.
  function syncTrack() {
    const next = index;
    if (size !== count || axis !== orientation) {
      resetInput?.();
      size = count;
      axis = orientation;
      target = next;
      if (selected !== next) selected = next;
      finish();
    } else if (target !== next || selected !== next) {
      untrack(() => settle(next));
    }
  }

  $effect.pre(syncTrack);

  function attach(host: HTMLDivElement) {
    viewport = host;
    let origin = 0;
    let displacement = 0;
    const input = gestureInput(host, vertical, page, {
      begin() {
        stopSpring();
        const edge = clamp(position);
        const excess = position - edge;
        // Undo the edge compression before applying it to a new drag.
        origin = resistance && partner === undefined && Math.abs(excess) < .25
          ? edge + 3 * excess / (1 - 4 * Math.abs(excess)) : position;
        displacement = 0;
      },
      move(offset: number) {
        displacement = offset;
        if (count < 2) {
          finish();
          return;
        }
        const raw = origin + offset;
        if (page) {
          if (!motionEnabled(host)) return;
          const direction = Math.sign(raw - target);
          const neighbor = target + direction;
          if (direction && neighbor === clamp(neighbor)) {
            if (partner === undefined || Math.sign(partner - target) !== direction) partner = neighbor;
            position = raw;
            return;
          }
        }
        const bounded = clamp(raw);
        const excess = raw - bounded;
        const value = bounded + (resistance ? excess / (3 + 4 * Math.abs(excess)) : 0);
        if (!vertical) {
          position = value;
          return;
        }
        position = target + Math.max(-1, Math.min(value - target, 1));
        const neighbor = target + Math.sign(position - target);
        partner = neighbor !== target && neighbor === clamp(neighbor) ? neighbor : undefined;
      },
      release(speed, edges) {
        const raw = origin + displacement;
        const velocity = momentum && (raw === clamp(raw) || (page && partner !== undefined))
          ? Math.max(-5, Math.min(speed, 5)) : 0;
        if (!vertical) {
          settle(Math.round(position + velocity * 0.14), velocity);
          return;
        }
        const projected = displacement + velocity * 0.14;
        const deliberate = Math.abs(displacement) >= Math.min(0.2, 100 / (page ? innerHeight : host.clientHeight));
        const direction = Math.abs(projected) >= 0.5 ? Math.sign(projected) : deliberate ? Math.sign(displacement) : 0;
        const next = page && partner !== undefined && Math.sign(partner - index) === direction
          ? partner : index + direction;
        // Momentum cannot cross an edge that was unavailable at pointer-down.
        const allowed = direction > 0 ? edges.end : edges.start;
        settle(allowed ? next : index, velocity);
      },
      cancel() {
        settle(index);
      },
      step(direction: number) {
        settle(index + direction);
      }
    });
    resetInput = () => input.reset();
    const stopWatching = watchMotion(host, () => {
      if (!motionEnabled(host)) finish();
    });
    return () => {
      finish();
      input.destroy();
      stopWatching();
      resetInput = undefined;
      viewport = undefined;
    };
  }

  function translation(i: number) {
    if (!vertical || page || position === index) return;
    const offset = index - position + Math.sign(i - index);
    return `translateY(${offset * 100}%)`;
  }

  function navigate(event: KeyboardEvent & { currentTarget: HTMLDivElement }) {
    if (event.target !== event.currentTarget || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowRight': {
        if (vertical) return;
        const forward = (event.key === 'ArrowRight') !== event.currentTarget.matches(':dir(rtl)');
        settle(index + (forward ? 1 : -1));
        break;
      }
      case 'ArrowDown': settle(index + (vertical ? 1 : -1)); break;
      case 'ArrowUp': settle(index + (vertical ? -1 : 1)); break;
      case 'Home': settle(0); break;
      case 'End': settle(count - 1); break;
      case 'Escape': settle(index); break;
      default: return;
    }
    event.preventDefault();
  }
</script>

<svelte:window onresize={page ? resizePage : undefined} />

{#if count}
  <!-- The viewport handles keyboard navigation in both modes; group preserves slide controls. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="ob-gesture" data-orientation={orientation} data-page={page || undefined}
    data-moving={vertical && (position !== index || partner !== undefined) || undefined}
    {role} tabindex="0" aria-label={label} {@attach attach}
    aria-roledescription={slider ? undefined : 'carousel'}
    aria-orientation={slider ? orientation : undefined}
    aria-valuemin={slider ? 1 : undefined} aria-valuemax={slider ? count : undefined}
    aria-valuenow={slider ? index + 1 : undefined} aria-valuetext={slider ? slides[index].label : undefined}
    onkeydown={navigate}>
    <div class="ob-gesture-strip" style:--position={vertical ? undefined : position}
      style:transform={page && position !== index ? `translateY(${(index - position) * 100}dvh)` : undefined}
      aria-live={slider || vertical ? undefined : 'polite'}>
      {#each visible as { item, i } (item.id)}
        <div class="ob-gesture-slide" inert={i !== index} role={slider ? undefined : 'group'}
          style:transform={translation(i)}
          aria-roledescription={slider ? undefined : 'slide'} aria-label={slider ? undefined : `${i + 1} of ${count}: ${item.label}`}>
          {@render slide(item, i)}
        </div>
      {/each}
    </div>
    {#if vertical && !slider}
      <span class="ob-gesture-status" aria-live="polite" aria-atomic="true">{index + 1} of {count}: {slides[index].label}</span>
    {/if}
  </div>
{/if}

<style>
  .ob-gesture {
    min-width: 0; overflow: clip; touch-action: pan-y pinch-zoom;
    background: var(--ob-bg); color: var(--ob-text); border-radius: var(--ob-space-3);
  }
  .ob-gesture:focus-visible { outline: 2px solid var(--ob-focus); outline-offset: 3px; }
  .ob-gesture[data-orientation="horizontal"] { cursor: grab; user-select: none; }
  .ob-gesture[data-orientation="horizontal"]:active { cursor: grabbing; }
  /* Inherit the nearest explicit direction; some builds rewrite :dir() as a language check. */
  :global([dir="rtl"]) { --ob-gesture-step: 100%; }
  :global([dir="ltr"]) { --ob-gesture-step: -100%; }
  .ob-gesture[data-orientation="horizontal"] > .ob-gesture-strip {
    display: flex;
    transform: translateX(calc(var(--ob-gesture-step, -100%) * var(--position)));
  }
  .ob-gesture-slide { flex: 0 0 100%; min-width: 0; overflow-wrap: anywhere; }
  .ob-gesture[data-orientation="vertical"] { block-size: var(--ob-gesture-height, min(24rem, 75dvh)); user-select: text; }
  .ob-gesture[data-orientation="vertical"] > .ob-gesture-strip {
    display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); height: 100%;
  }
  .ob-gesture[data-orientation="vertical"] > .ob-gesture-strip > .ob-gesture-slide {
    grid-area: 1 / 1; min-height: 0; height: 100%; overflow: auto; overscroll-behavior: contain;
  }
  .ob-gesture[data-page] { block-size: auto; overflow: visible; overflow-anchor: none; }
  .ob-gesture[data-page] > .ob-gesture-strip { position: relative; display: flow-root; height: auto; }
  .ob-gesture[data-page] > .ob-gesture-strip > .ob-gesture-slide {
    min-height: var(--ob-gesture-height, 100dvh);
    height: auto;
    overflow: visible;
  }
  .ob-gesture[data-page][data-moving] { overflow: clip; }
  .ob-gesture[data-page] > .ob-gesture-strip > .ob-gesture-slide[inert] {
    position: absolute; inset-inline: 0;
  }
  .ob-gesture[data-page] > .ob-gesture-strip > .ob-gesture-slide[inert]:first-child {
    bottom: calc(100% + var(--ob-gesture-gap, 0px));
  }
  .ob-gesture[data-page] > .ob-gesture-strip > .ob-gesture-slide[inert]:last-child {
    top: calc(100% + var(--ob-gesture-gap, 0px));
  }
  .ob-gesture-status { position: absolute; inset: 0 auto auto 0; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
