// Measure clipping in viewport pixels, then position in the trigger's local CSS pixels.
export function trackActionMenu(host: HTMLElement, menu: HTMLElement) {
  const ancestors: HTMLElement[] = [];
  for (let parent = host.parentElement; parent; parent = parent.parentElement) {
    ancestors.push(parent);
  }

  function place() {
    const trigger = host.getBoundingClientRect();
    if (!trigger.width || !trigger.height) return;
    let left = 0, top = 0;
    let right = document.documentElement.clientWidth;
    let bottom = document.documentElement.clientHeight;
    for (const parent of ancestors) {
      const { overflowX, overflowY } = getComputedStyle(parent);
      if (overflowX === 'visible' && overflowY === 'visible') continue;
      const rect = parent.getBoundingClientRect();
      if (overflowX !== 'visible' && parent.offsetWidth) {
        const scale = rect.width / parent.offsetWidth;
        const start = rect.left + parent.clientLeft * scale;
        left = Math.max(left, start);
        right = Math.min(right, start + parent.clientWidth * scale);
      }
      if (overflowY !== 'visible' && parent.offsetHeight) {
        const scale = rect.height / parent.offsetHeight;
        const start = rect.top + parent.clientTop * scale;
        top = Math.max(top, start);
        bottom = Math.min(bottom, start + parent.clientHeight * scale);
      }
    }

    const scaleX = trigger.width / host.offsetWidth;
    const scaleY = trigger.height / host.offsetHeight;
    const min = (left - trigger.left) / scaleX + 4;
    const max = (right - trigger.left) / scaleX - 4;
    menu.style.maxWidth = `${Math.max(0, max - min)}px`;
    const width = menu.offsetWidth;
    menu.dataset.end = String(width > max);
    // Either alignment can overflow in a narrow pane. Keep any author-defined
    // alignment that fits and shift only the remaining overflow.
    const x = menu.offsetLeft;
    menu.style.translate = `${Math.max(min, Math.min(x, max - width)) - x}px`;

    const above = (trigger.top - top) / scaleY;
    const below = (bottom - trigger.bottom) / scaleY;
    const gap = 6;
    const height = menu.scrollHeight + menu.offsetHeight - menu.clientHeight;
    const flip = height + gap > below && above > below;
    menu.dataset.above = String(flip);
    menu.style.setProperty('--ob-menu-space', `${Math.max(0, (flip ? above : below) - gap)}px`);
  }

  place();
  const observer = new ResizeObserver(place);
  for (const element of [host, menu, ...ancestors]) observer.observe(element);
  window.addEventListener('resize', place);
  for (const parent of ancestors) parent.addEventListener('scroll', place);
  window.addEventListener('scroll', place);
  return () => {
    observer.disconnect();
    window.removeEventListener('resize', place);
    window.removeEventListener('scroll', place);
    for (const parent of ancestors) parent.removeEventListener('scroll', place);
  };
}
