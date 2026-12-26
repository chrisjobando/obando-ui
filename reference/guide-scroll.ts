export function trackGuide(main: HTMLElement, select: (href: string) => void, canScrollSmoothly: () => boolean) {
  const header = document.querySelector<HTMLElement>('.masthead')!;
  const picker = document.querySelector<HTMLElement>('.mobile-index')!;
  const root = document.documentElement;
  const restoration = history.scrollRestoration;
  history.scrollRestoration = 'manual';
  let targets: HTMLElement[] = [];
  let active: HTMLElement | undefined;
  let inset = 0;
  let frame = 0;
  let moving = false;
  let aligned = true;
  let settle: ReturnType<typeof setTimeout>;

  function position(target: HTMLElement) {
    const top = scrollY + target.getBoundingClientRect().top - inset;
    return Math.max(0, Math.min(top, root.scrollHeight - innerHeight));
  }

  function measureInset() {
    root.style.setProperty('--guide-header', `${header.offsetHeight}px`);
    root.style.setProperty('--guide-picker', `${picker.offsetHeight}px`);
    inset = parseFloat(getComputedStyle(root).scrollPaddingTop);
  }

  function measure() {
    measureInset();
    // Fonts, the responsive preview and the sticky picker can change height after a deep link.
    if (aligned && !moving && active?.isConnected) {
      const top = position(active);
      if (Math.abs(scrollY - top) > 1) window.scrollTo({ top, behavior: 'instant' });
    }
  }

  function resized() {
    clearTimeout(settle);
    moving = false;
    measure();
  }

  function sync() {
    frame = 0;
    if (!active?.isConnected || moving) return;
    aligned = Math.abs(scrollY - position(active)) <= 1;
    if (aligned) return;
    const line = inset + Math.min(96, (innerHeight - inset) / 4);
    let next = targets[0];
    for (const target of targets) {
      if (target.getBoundingClientRect().top > line) break;
      next = target;
    }
    if (scrollY + innerHeight >= root.scrollHeight - 1) next = targets[targets.length - 1];
    if (next !== active) {
      active = next;
      select(`#${next.id}`);
    }
  }

  function scrolled() {
    if (moving && active) {
      clearTimeout(settle);
      const top = position(active);
      if (!canScrollSmoothly()) window.scrollTo({ top, behavior: 'instant' });
      if (Math.abs(scrollY - top) > 1) {
        // A second jump can end the first one. Don't select intermediate
        // headings unless the user actually stops short of the destination.
        settle = setTimeout(() => {
          moving = false;
          sync();
        }, 150);
        return;
      }
      moving = false;
    }
    if (!frame) frame = requestAnimationFrame(sync);
  }

  function go(topic: string | undefined, smooth: boolean, focus = true) {
    clearTimeout(settle);
    cancelAnimationFrame(frame);
    frame = 0;
    measureInset();
    if (!topic) {
      active = undefined;
      targets = [];
      moving = false;
      if (scrollY) window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    const target = document.getElementById(topic.slice(1));
    if (!target || !main.contains(target)) throw new Error(`Missing guide destination: ${topic}`);
    targets = Array.from(main.querySelectorAll<HTMLElement>('#Foundations, h2[id^="foundation-"]'));
    active = target;
    aligned = true;
    if (focus) target.focus({ preventScroll: true });
    const top = position(target);
    moving = smooth && canScrollSmoothly() && Math.abs(scrollY - top) > 1;
    window.scrollTo({ top, behavior: moving ? 'smooth' : 'instant' });
  }

  const observer = new ResizeObserver(measure);
  for (const node of [header, picker, main]) observer.observe(node);
  // Resize precedes scroll, whereas ResizeObserver runs after animation frames.
  window.addEventListener('resize', resized);
  window.addEventListener('scroll', scrolled, { passive: true });
  return {
    go,
    destroy() {
      observer.disconnect();
      window.removeEventListener('resize', resized);
      window.removeEventListener('scroll', scrolled);
      cancelAnimationFrame(frame);
      clearTimeout(settle);
      history.scrollRestoration = restoration;
      root.style.removeProperty('--guide-header');
      root.style.removeProperty('--guide-picker');
    }
  };
}
