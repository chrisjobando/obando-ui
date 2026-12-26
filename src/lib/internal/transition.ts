import type { TransitionConfig } from 'svelte/transition';
import { motionEnabled } from './motion.js';

// Svelte reuses transition options on reversal. Finish our own animation rather
// than cancelling it so the framework still completes the pending DOM update.
export function motionTransition(node: Element, config: TransitionConfig): TransitionConfig {
  if (!motionEnabled(node)) return { duration: 0 };
  const { css, tick } = config;
  return {
    ...config,
    css: (t, u) => `--ob-transition: 1; ${css?.(t, u) ?? ''}`,
    tick(t, u) {
      tick?.(t, u);
      if (t === 0 || t === 1 || motionEnabled(node)) return;
      for (const animation of node.getAnimations()) {
        const effect = animation.effect;
        if (effect instanceof KeyframeEffect && effect.getKeyframes()[0]?.['--ob-transition']) animation.finish();
      }
    }
  };
}
