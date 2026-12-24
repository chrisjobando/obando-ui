const moving = new WeakMap<HTMLElement, Animation>();
export const motionPreference = '(prefers-reduced-motion: no-preference) and (forced-colors: none)';
export const canMove = () => matchMedia(motionPreference).matches && typeof KeyframeEffect !== 'undefined'
  && 'pseudoElement' in KeyframeEffect.prototype;

// Sample once per movement. The destination and timing stay predictable.
export const elasticity = () => .9 + Math.random() * .2;

export const choiceTargets = `.ob-tabs[role=tablist] [role=tab], .ob-radios .ob-choice, .ob-choice input[role=switch],
  .ob-choice:has(input[type=checkbox]:not([role=switch])), .ob-card, .ob-accordion button[aria-expanded],
  .ob-vertical > :is(a,button), .ob-track > button`;

export function attraction(host: HTMLElement, targets = choiceTargets,
  tracks = '.ob-tabs[role=tablist],.ob-radios .ob-cluster,.ob-vertical,.ob-track', dots = '.ob-carousel,.ob-stepper') {
  const fine = matchMedia(`${motionPreference} and (hover: hover) and (pointer: fine)`);
  const controller = new AbortController();
  const options = { passive: true, signal: controller.signal };
  let current: HTMLElement | undefined;
  let frame = 0;
  let x = 0;
  let y = 0;

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    current?.style.removeProperty('--ob-pull-x');
    current?.style.removeProperty('--ob-pull-y');
    current?.style.removeProperty('--ob-proximity');
    current = undefined;
  }

  function paint() {
    frame = 0;
    // Only the nearest face responds, even where two controls share an edge.
    const reach = 18;
    let distance = reach;
    let nearest: HTMLElement | undefined;
    let bounds: DOMRect | undefined;
    for (const target of host.querySelectorAll<HTMLElement>(targets)) {
      if (target.closest('[inert], [hidden], dialog:not([open])')) continue;
      const rect = target.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      const gap = Math.hypot(Math.max(rect.left - x, 0, x - rect.right), Math.max(rect.top - y, 0, y - rect.bottom));
      if (gap < distance) {
        distance = gap;
        nearest = target;
        bounds = rect;
      }
    }
    if (!nearest || !bounds || nearest.matches(':disabled,[aria-disabled=true],[aria-pressed=true],[aria-selected=true],[aria-current]:not([aria-current=false]),:has(input:is(:checked,:disabled))')) return clear();

    const track = nearest.closest<HTMLElement>(tracks);
    const face = track ?? nearest;
    if (face !== current) clear();
    current = face;
    const strength = 1 - distance / reach;
    if (track) {
      const selected = track.querySelector('[aria-selected=true],[aria-pressed=true],[aria-current]:not([aria-current=false]),.ob-choice:has(input:checked)');
      if (!selected) return clear();
      const buttons = Array.from(track.children);
      const steps = buttons.indexOf(nearest) - buttons.indexOf(selected);
      const { extra } = momentum(Math.abs(steps), false);
      const pull = (1 + .4 * Math.min(extra, 3)) * strength;
      const from = selected.getBoundingClientRect();
      if (track.classList.contains('ob-cluster')) {
        const angle = Math.atan2(bounds.top - from.top, bounds.left - from.left);
        track.style.setProperty('--ob-pull-x', `${Math.cos(angle) * 1.75 * pull}px`);
        track.style.setProperty('--ob-pull-y', `${Math.sin(angle) * 1.75 * pull}px`);
        return;
      }
      const size = from.top !== bounds.top ? bounds.height : bounds.width;
      const limit = track.matches(dots) ? 1.25 : 5;
      const lean = Math.sign(steps) * Math.min(limit, size * .05) * pull;
      track.style.setProperty('--ob-pull-x', `${lean}px`);
      return;
    }
    const dx = x - bounds.left - bounds.width / 2;
    const dy = y - bounds.top - bounds.height / 2;
    if (current instanceof HTMLInputElement) {
      // The switch has 18px of travel. Only pull toward the opposite stop.
      const direction = current.checked !== current.matches(':dir(rtl)') ? -1 : 1;
      const toward = Math.max(0, Math.min(1, .5 + direction * dx / 18));
      current.style.setProperty('--ob-pull-x', `${direction * toward * strength * 2.5}px`);
      return;
    }
    const pull = (offset: number, size: number) => Math.max(-.5, Math.min(.5, offset / size)) * strength;
    current.style.setProperty('--ob-proximity', String(strength));
    if (!current.matches('.ob-button')) return;
    current.style.setProperty('--ob-pull-x', `${pull(dx, bounds.width) * 4}px`);
    current.style.setProperty('--ob-pull-y', `${pull(dy, bounds.height) * 2 - strength}px`);
  }

  host.addEventListener('pointermove', event => {
    if (!fine.matches || event.pointerType === 'touch' || event.buttons) return clear();
    x = event.clientX;
    y = event.clientY;
    if (!frame) frame = requestAnimationFrame(paint);
  }, options);
  host.addEventListener('pointerdown', () => {
    if (!current?.matches(tracks) && !current?.matches('input[role=switch]')) clear();
  }, options);
  for (const event of ['pointerup', 'pointerleave', 'pointercancel', 'keydown']) host.addEventListener(event, clear, options);
  window.addEventListener('scroll', () => {
    // A scroll and fresh pointer move can share a frame. Paint uses the new bounds.
    if (!frame) clear();
  }, { ...options, capture: true });
  window.addEventListener('blur', clear, options);
  window.addEventListener('resize', clear, options);
  fine.addEventListener('change', clear, options);
  return { destroy() { controller.abort(); clear(); } };
}

function thumbShape(speed: number, direction: number) {
  const straight = speed * 2;
  const tail = speed * 5.5;
  // The integral of the cos^8 taper contributes 128/315 of its rectangle.
  const extra = straight + tail * 128 / 315;
  const area = Math.PI * 8 ** 2;
  const radius = area / (extra + Math.sqrt(extra ** 2 + Math.PI * area));
  const points = [];
  for (const side of [1, -1]) {
    for (let i = 0; i <= 16; i++) {
      const angle = Math.PI * (i / 16 - .5);
      const arc = Math.cos(angle);
      const drag = side === -direction ? tail * arc ** 8 : 0;
      // Let the tip lag just below the thumb's center, without moving the track.
      points.push({ x: side * (straight / 2 + radius * arc + drag), y: side * radius * Math.sin(angle) + drag * .15 });
    }
  }
  return points;
}

export function outline(points: { x: number; y: number }[], width: number, height: number) {
  return `polygon(${points.map(point =>
    `${(50 + point.x * 100 / width).toFixed(2)}% ${(50 + point.y * 100 / height).toFixed(2)}%`
  ).join(',')})`;
}

function travelThumb(target: HTMLInputElement, checked: boolean, slow: boolean) {
  const step = target.matches(':dir(rtl)') ? -18 : 18;
  const to = checked ? step : 0;
  let from = checked ? 0 : step;
  const pseudoElement = '::before';
  const previous = moving.get(target);
  const style = getComputedStyle(target, pseudoElement);
  const interrupted = previous?.playState === 'running' && style.clipPath !== 'none';
  const initial = interrupted ? { transform: style.transform, clipPath: style.clipPath } : undefined;
  if (initial) from = new DOMMatrixReadOnly(initial.transform).m41;
  previous?.cancel();
  if (from === to) return;

  const direction = Math.sign(to - from);
  const give = elasticity();
  const overshoot = (to - from) * .07 * give;
  const frames = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    // Compress just past the stop, then spend the last three frames returning.
    const travel = Math.min(1, t / .75);
    const progress = 1 - (1 - travel) ** 3 * (1 + 3 * travel);
    const x = t <= .75
      ? from + (to + overshoot - from) * progress
      : to + overshoot * ((1 - t) / .25) ** 2;
    const stretch = give * Math.sin(Math.PI * (.65 * travel + .35 * progress)) ** 2;
    const compression = 1 - .065 * give * Math.max(0, 1 - Math.abs(t - .75) / .25);
    return {
      offset: t,
      transform: `translateX(${x}px) scale(${2 * compression},${1 / compression})`,
      clipPath: outline(thumbShape(stretch, direction), 32, 16),
      borderRadius: '0px'
    };
  });
  if (initial) {
    Object.assign(frames[0], initial);
    // Interpolate from the actual silhouette when the switch reverses.
    frames.splice(1, 1);
  }
  const animation = target.animate(frames, { pseudoElement, duration: slow ? 480 : 120 });
  moving.set(target, animation);
}

export type Playback = { enabled: boolean; slow: boolean };
export type LineSettings = Playback & { index: number };

// Stretch keeps growing beyond the timing cap, with a limit for very large tab sets.
export function momentum(distance: number, slow: boolean) {
  const extra = Math.min(4, Math.max(0, distance - 1));
  return { extra, stretch: .18 + .14 * extra, duration: (200 + Math.min(2, extra) * 45) * (slow ? 4 : 1) };
}

// Read the opt-in stylesheet at interaction time, including after hydration.
function playback(host: HTMLElement): Playback {
  const rate = Number(getComputedStyle(host).getPropertyValue('--ob-momentum'));
  return { enabled: rate > 0, slow: rate === 4 };
}

export function switchMotion(input: HTMLInputElement, checked: boolean | undefined) {
  const preference = matchMedia(motionPreference);
  const cancel = () => moving.get(input)?.cancel();
  preference.addEventListener('change', cancel);
  return {
    update(next: boolean | undefined) {
      const previous = checked;
      checked = next;
      if (previous === undefined || next === undefined || !canMove()) return cancel();
      const { enabled, slow } = playback(input);
      if (!enabled) return cancel();
      if (previous !== next) travelThumb(input, next, slow);
    },
    destroy() { preference.removeEventListener('change', cancel); cancel(); }
  };
}

export function radioMotion(host: HTMLElement, value: string | undefined) {
  const preference = matchMedia(motionPreference);
  let outgoing: Animation | undefined;
  let incoming: Animation | undefined;
  function cancel() {
    outgoing?.cancel();
    incoming?.cancel();
  }
  preference.addEventListener('change', cancel);
  return {
    update(next: string | undefined) {
      const previous = value;
      value = next;
      if (previous === next) return;
      const { enabled, slow } = playback(host);
      if (!enabled || !canMove()) return cancel();
      const inputs = Array.from(host.querySelectorAll<HTMLInputElement>('input[type=radio]'));
      const from = inputs.findIndex(input => input.value === previous);
      const to = inputs.findIndex(input => input.value === next);
      if (from < 0 || to < 0) return cancel();
      const source = inputs[from];
      const target = inputs[to];
      const start = source.getBoundingClientRect();
      const end = target.getBoundingClientRect();
      if (!start.width || !end.width) return cancel();
      const angle = Math.atan2(end.top - start.top, end.left - start.left);
      const edge = start.width / 2 - 2;
      const pose = (offset: number, size: number) =>
        `translate(${Math.cos(angle) * offset}px, ${Math.sin(angle) * offset}px) scale(${size})`;
      const initial = incoming?.playState === 'running' ? getComputedStyle(source, '::before').transform : pose(0, 1);
      cancel();

      // Only the facing edges are visible; the middle of the trip is below the surface.
      const { duration } = momentum(Math.abs(to - from), slow);
      const options = { pseudoElement: '::before', duration };
      outgoing = source.animate([
        { transform: initial, easing: 'ease-in' },
        { offset: .4, transform: pose(edge, 0) },
        { transform: pose(edge, 0) }
      ], options);
      incoming = target.animate([
        { transform: pose(-edge, 0) },
        { offset: .49, transform: pose(-edge, 0), easing: 'cubic-bezier(.22,.7,.35,1)' },
        { offset: .8, transform: pose(1, 1.1), easing: 'ease-out' },
        { transform: pose(0, 1) }
      ], options);
    },
    destroy() { preference.removeEventListener('change', cancel); cancel(); }
  };
}

/** Keep the leading edge ahead of the trailing edge in either direction. */
export function segmentMotion(host: HTMLElement, index: number) {
  const fine = matchMedia(`${motionPreference} and (hover: hover) and (pointer: fine)`);
  function clear() {
    host.style.removeProperty('--ob-hover-index');
  }
  function hover(event: PointerEvent) {
    if (!fine.matches || event.pointerType === 'touch' || !(event.target instanceof Element)) return clear();
    const option = event.target.closest('button,label');
    if (option?.parentElement !== host || option.matches(':disabled,:has(input:disabled)')) return clear();
    host.style.setProperty('--ob-hover-index', String(Array.from(host.children).indexOf(option)));
  }
  host.addEventListener('pointerover', hover);
  host.addEventListener('keydown', clear);
  host.addEventListener('pointerleave', clear);
  host.addEventListener('pointercancel', clear);
  fine.addEventListener('change', clear);
  return {
    update(next: number) {
      const delta = next - index;
      host.dataset.backward = String(delta < 0);
      host.style.setProperty('--ob-step-count', String(Math.max(1, Math.abs(delta))));
      index = next;
    },
    destroy() {
      host.removeEventListener('pointerover', hover);
      host.removeEventListener('keydown', clear);
      host.removeEventListener('pointerleave', clear);
      host.removeEventListener('pointercancel', clear);
      fine.removeEventListener('change', clear);
      clear();
    }
  };
}

export function tabMotion(host: HTMLElement, index: number) {
  const motion = selectionTravel(host, { index, ...playback(host) });
  return {
    update(next: number) { motion.update({ index: next, ...playback(host) }); },
    destroy: motion.destroy
  };
}

// The tab labels use the same stretch as the fill to keep their ink aligned.
export function selectionTravel(track: HTMLElement, settings: LineSettings) {
  const preference = matchMedia(motionPreference);
  const tabs = track.matches('.ob-tabs[role=tablist]');
  let position: Animation | undefined;
  let stretch: Animation | undefined;
  function cancel() {
    position?.cancel();
    stretch?.cancel();
    track.style.removeProperty('--ob-travel-time');
  }
  preference.addEventListener('change', cancel);
  return {
    update(next: LineSettings) {
      const from = settings.index;
      const delta = next.index - from;
      const speedChanged = next.slow !== settings.slow;
      const hasStops = settings.index >= 0 && next.index >= 0;
      settings = next;
      if (!next.enabled || !canMove() || !hasStops || (speedChanged && !delta)) return cancel();
      if (!delta) return;
      const { extra, duration, stretch: amount } = momentum(Math.abs(delta), next.slow);
      const give = elasticity();
      const start = stretch?.playState === 'running' ? getComputedStyle(track).getPropertyValue('--ob-stretch') : '0';
      const origin = position?.playState === 'running' ? getComputedStyle(track).getPropertyValue('--ob-tab-position') : String(from);
      cancel();
      // A style read can start a CSS transition before the new duration is known.
      // Run both tab properties on the same timeline, including on reversal.
      if (tabs) {
        position = track.animate([
          { '--ob-tab-position': origin }, { '--ob-tab-position': String(next.index) }
        ], { duration, easing: 'cubic-bezier(.3,.05,.22,1.18)' });
      } else {
        track.style.setProperty('--ob-travel-time', `${duration}ms`);
      }
      stretch = track.animate([
        { '--ob-stretch': start, easing: 'ease-out' },
        { offset: .3, '--ob-stretch': String(amount + .18 * (give - 1)), easing: 'cubic-bezier(.35,0,.2,1)' },
        { offset: .78, '--ob-stretch': String(-give * (.04 + extra * .015)), easing: 'ease-out' },
        { '--ob-stretch': '0' }
      ], { duration });
    },
    destroy() {
      preference.removeEventListener('change', cancel);
      cancel();
    }
  };
}

export function rangeMotion(host: HTMLElement, fill: number) {
  const preference = matchMedia(motionPreference);
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const pair = host.closest<HTMLElement>('[data-ob-range-group]') ?? host;
  let drag: { pointerId: number; give: number } | undefined;
  // Either slider drives both samples. Keep the same give even if the thumb pauses.
  pair.addEventListener('pointerdown', event => {
    if (event.target instanceof HTMLInputElement && event.target.type === 'range' && playback(host).enabled && canMove()) {
      drag = { pointerId: event.pointerId, give: elasticity() };
    }
  }, options);
  function endDrag(event: PointerEvent) {
    if (event.pointerId === drag?.pointerId) drag = undefined;
  }
  window.addEventListener('pointerup', endDrag, options);
  window.addEventListener('pointercancel', endDrag, options);
  let timer: ReturnType<typeof setTimeout>;
  function settle() {
    clearTimeout(timer);
    host.style.removeProperty('--ob-thumb-scale');
  }
  function cancel() {
    drag = undefined;
    settle();
  }
  window.addEventListener('blur', cancel, options);
  preference.addEventListener('change', cancel, options);
  return {
    update(next: number) {
      const delta = next - fill;
      fill = next;
      if (!delta) return;
      const { enabled, slow } = playback(host);
      if (!enabled || !canMove()) return cancel();
      const amount = (drag?.give ?? elasticity()) * Math.min(.3, .1 + Math.abs(delta) / 100);
      host.style.setProperty('--ob-thumb-scale', `${1 + amount}, ${1 / (1 + amount)}`);
      clearTimeout(timer);
      timer = setTimeout(settle, slow ? 400 : 100);
    },
    destroy() { controller.abort(); cancel(); }
  };
}

// Hover draws in the rear edge; travel keeps the full tapered stroke.
function lineShape(length: number, weight: number, direction: number, pull = 0) {
  const head = 1.5 + 2 * weight;
  const tail = Math.max(.25, 1.5 - .8 * weight);
  const left = -length / 2 + (direction > 0 ? tail + pull : head);
  const right = length / 2 - (direction > 0 ? head : tail + pull);
  const points: { x: number; y: number }[] = [];
  for (const side of [1, -1]) {
    const radius = side === direction ? head : tail;
    const center = side === 1 ? right : left;
    for (let i = 0; i <= 8; i++) {
      const angle = Math.PI * (i / 8 - .5);
      points.push({ x: center + side * radius * Math.cos(angle), y: side * radius * Math.sin(angle) });
    }
    for (let i = 1; i < 24; i++) {
      const u = side === 1 ? 1 - i / 24 : i / 24;
      const along = direction > 0 ? u : 1 - u;
      const thickness = tail + (head - tail) * (.24 * along + .76 * along ** 7);
      points.push({ x: left + (right - left) * u, y: side * thickness });
    }
  }
  // Normalize the outline area so the tapered line carries the same ink as the resting line.
  const area = points.reduce((sum, point, i) => {
    const next = points[(i + 1) % points.length];
    return sum + (point.x * next.y - next.x * point.y) / 2;
  }, 0);
  for (const point of points) point.y *= length * 3 / area;
  return points;
}

export function lineMotion(nav: HTMLElement, settings: LineSettings) {
  const pseudoElement = '::after';
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const cancel = () => moving.get(nav)?.cancel();
  let leaning = 0;
  let destination: HTMLElement | undefined;

  function draw(from: number, to: number, lean: number) {
    const style = getComputedStyle(nav, pseudoElement);
    const slot = parseFloat(style.width);
    if (!slot || slot < 24 || !playback(nav).enabled) return;
    const step = nav.matches(':dir(rtl)') ? -slot : slot;
    const length = slot * parseFloat(style.getPropertyValue('--ob-fill'));
    const initial = style.clipPath.startsWith('polygon') ? style.clipPath : undefined;
    const start = initial ? new DOMMatrixReadOnly(style.transform).m41 : from * step;
    const end = to * step;
    const direction = Math.sign(lean * step || end - start) || 1;
    const give = elasticity();
    const shape = (weight: number, pull = 0) => outline(lineShape(length, weight * give, direction, pull * give), slot, 15);
    const rest = shape(0);
    cancel();
    if (from === to) {
      const transform = `translateX(${end}px)`;
      const { extra } = momentum(Math.abs(lean), settings.slow);
      moving.set(nav, nav.animate([
        { transform, clipPath: initial ?? rest },
        { transform, clipPath: lean ? shape(.45 + .15 * extra, length * (.18 + .07 * extra)) : rest }
      ], { pseudoElement, duration: settings.slow ? 560 : 140, easing: 'ease-out', fill: lean ? 'forwards' : 'none' }));
      return;
    }

    // A click or reversal starts at the painted position and silhouette.
    const { extra, duration } = momentum(Math.abs(end - start) / slot, settings.slow);
    const overshoot = direction * Math.min(5, Math.abs(end - start) * .025 * give);
    const frames = [
      { offset: 0, transform: `translateX(${start}px)`, clipPath: initial ?? rest },
      { offset: .12, clipPath: shape(.65 + .15 * extra, length * .04) },
      { offset: .48, clipPath: shape(1 + .28 * extra, -length * (.04 + .09 * extra)) },
      { offset: .87, clipPath: shape(.55 + .14 * extra, -length * (.02 + .05 * extra)) },
      { offset: .96, transform: `translateX(${end + overshoot}px)`, clipPath: shape(.2, length * .045), easing: 'ease-in-out' },
      { offset: 1, transform: `translateX(${end}px)`, clipPath: rest }
    ];
    const animation = nav.animate(frames, {
      pseudoElement, duration, easing: extra > 0 ? 'cubic-bezier(.38,.02,.22,1)' : 'cubic-bezier(.23,.12,.24,1)'
    });
    moving.set(nav, animation);
    animation.onfinish = () => {
      if (moving.get(nav) === animation && destination) preview(destination);
    };
  }

  function preview(link?: EventTarget | null) {
    destination = link instanceof HTMLElement && link.parentElement === nav ? link : undefined;
    const index = destination ? Array.from(nav.children).indexOf(destination) : -1;
    const lean = index < 0 ? 0 : index - settings.index;
    if (lean === leaning || settings.index < 0 || !settings.enabled || !canMove()) return;
    const active = moving.get(nav);
    if (active?.playState === 'running' && active.onfinish) return;
    leaning = lean;
    draw(settings.index, settings.index, lean);
  }
  nav.addEventListener('pointerover', event => {
    if (event.pointerType === 'mouse' && matchMedia('(hover: hover) and (pointer: fine)').matches) {
      preview(event.target instanceof Element ? event.target.closest('button,a') : null);
    }
  }, options);
  nav.addEventListener('pointerleave', () => preview(), options);
  nav.addEventListener('pointercancel', () => preview(), options);
  nav.addEventListener('focusin', event => {
    if (event.target instanceof Element && event.target.matches(':focus-visible')) preview(event.target);
  }, options);
  nav.addEventListener('focusout', event => {
    if (!(event.relatedTarget instanceof Node && nav.contains(event.relatedTarget))) preview();
  }, options);
  function clear() {
    leaning = 0;
    destination = undefined;
    cancel();
  }
  window.addEventListener('resize', clear, options);
  matchMedia(motionPreference).addEventListener('change', clear, options);
  return {
    update(next: LineSettings) {
      const from = settings.index;
      if (next.slow !== settings.slow) clear();
      settings = next;
      if (from < 0 || next.index < 0 || !next.enabled || !canMove()) return clear();
      if (from === next.index) return;
      leaning = 0;
      destination = undefined;
      draw(from, next.index, 0);
    },
    destroy() { controller.abort(); cancel(); }
  };
}
