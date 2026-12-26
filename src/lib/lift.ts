import { quadInOut } from 'svelte/easing';
import { slide, type TransitionConfig } from 'svelte/transition';
import { motionTransition } from './internal/transition.js';

/** Reversible row transition. Slow playback affects only this row, never the undo deadline. */
export function lift(node: HTMLElement, { slow = false }: { slow?: boolean } = {}): TransitionConfig {
  const slideCss = slide(node).css!;
  return motionTransition(node, {
    duration: slow ? 960 : 240,
    easing: quadInOut,
    css(t, u) {
      return `${slideCss(t, u)}; transform: translateY(${-8 * u}px); opacity: ${t};`;
    }
  });
}
