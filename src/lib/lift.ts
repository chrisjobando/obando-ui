import { quadInOut } from 'svelte/easing';
import { prefersReducedMotion } from 'svelte/motion';
import { slide, type TransitionConfig } from 'svelte/transition';

/** Reversible row transition. Slow playback affects only this row, never the undo deadline. */
export function lift(node: HTMLElement, { slow = false }: { slow?: boolean } = {}): TransitionConfig {
  if (prefersReducedMotion.current) return { duration: 0 };
  const slideCss = slide(node).css!;
  return {
    duration: slow ? 960 : 240,
    easing: quadInOut,
    css(t, u) {
      return `${slideCss(t, u)}; transform: translateY(${-8 * u}px); opacity: ${t}; --ob-lifting: 1;`;
    },
    tick(t) {
      // Svelte caches the transition during reversal. Finish only our animation if motion changes.
      if (t === 0 || t === 1 || !prefersReducedMotion.current) return;
      for (const animation of node.getAnimations()) {
        const effect = animation.effect;
        if (effect instanceof KeyframeEffect && effect.getKeyframes()[0]?.['--ob-lifting']) animation.finish();
      }
    }
  };
}
