import { motionEnabled, watchMotion } from '../src/lib/internal/motion';
import { elasticity, outline, swipePressure } from '../src/lib/momentum';
import { fullLine } from './motion';

// Only the historical sample overrides the packaged indicators.
export function previousMotion(sample: HTMLElement) {
  const nav = sample.querySelector('nav');
  if (nav) {
    const travel = new MutationObserver(() => {
      const face = getComputedStyle(nav, '::after');
      const width = parseFloat(face.width);
      const length = width * parseFloat(face.getPropertyValue('--ob-fill'));
      for (const animation of nav.getAnimations({ subtree: true })) {
        const effect = animation.effect;
        if (!(effect instanceof KeyframeEffect) || effect.pseudoElement !== '::after') continue;
        const frames = effect.getKeyframes();
        const from = frames[0]?.transform;
        const to = frames.at(-1)?.transform;
        if (typeof from !== 'string' || typeof to !== 'string' || from === to) continue;
        const direction = Math.sign(new DOMMatrixReadOnly(to).m41 - new DOMMatrixReadOnly(from).m41);
        const give = elasticity();
        const weights = [0, .65, 1, .5, .15, 0];
        frames.forEach((frame, i) => {
          if (weights[i]) frame.clipPath = outline(fullLine(length, direction * weights[i], give), width, 15);
        });
        effect.setKeyframes(frames);
      }
    });
    travel.observe(nav, { subtree: true, attributeFilter: ['aria-current'] });
    return () => travel.disconnect();
  }

  const dots = sample.querySelector<HTMLElement>('.ob-carousel');
  if (!dots) return;
  const face = getComputedStyle(dots, '::before');
  const pressure = swipePressure(0);
  const draw = () => {
    const amount = pressure(Number(dots.style.getPropertyValue('--ob-current')));
    const width = parseFloat(face.width);
    const height = parseFloat(face.height);
    if (!width || !height || Math.abs(amount) < .01 || !motionEnabled(sample)) {
      sample.style.removeProperty('--previous-dot');
      return;
    }
    const pull = sample.matches(':dir(rtl)') ? -amount : amount;
    const points = Array.from({ length: 48 }, (_, i) => {
      const angle = i * Math.PI / 24;
      const x = Math.cos(angle);
      const rear = Math.max(0, -Math.sign(pull) * x);
      return {
        x: 6 * x + pull * (3 - 12 * rear ** 3),
        y: 6 * Math.sin(angle) * (1 + .25 * x * pull)
      };
    });
    sample.style.setProperty('--previous-dot', outline(points, width, height));
  };
  const observer = new MutationObserver(draw);
  observer.observe(dots, { attributeFilter: ['style'] });
  const unwatch = watchMotion(sample, draw);
  return () => { observer.disconnect(); unwatch(); };
}
