<script lang="ts">
  import { tick } from 'svelte';
  import Button from './Button.svelte';

  type Action = { label: string; run: () => void; disabled?: boolean };
  let { label, actions }: { label: string; actions: readonly Action[] } = $props();
  const uid = $props.id();
  let host: HTMLDivElement;
  let expanded = $state(false);
  let alignEnd = $state(false);
  let above = $state(false);

  function dismiss(restore = false) {
    expanded = false;
    if (restore) host.querySelector('button')?.focus();
  }
  function outside(event: Event) {
    if (expanded && !event.composedPath().includes(host)) dismiss();
  }
  async function toggle() {
    if (expanded) return dismiss();
    const rect = host.getBoundingClientRect();
    alignEnd = rect.left + 240 > window.innerWidth && rect.right >= 240;
    above = rect.bottom + Math.min(actions.length * 44 + 24, 320) > window.innerHeight
      && rect.top > window.innerHeight - rect.bottom;
    expanded = true;
    await tick();
    if (expanded) host.querySelector<HTMLButtonElement>('.ob-menu button:enabled')?.focus();
  }
  function onkey(event: KeyboardEvent) {
    if (!expanded || !event.composedPath().includes(host)) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      dismiss(true);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const items = [...host.querySelectorAll<HTMLButtonElement>('.ob-menu button:enabled')];
      const index = items.findIndex(item => item === document.activeElement);
      event.preventDefault();
      items[(index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
    }
  }
</script>

<svelte:window onpointerdown={outside} onfocusin={outside} onkeydown={onkey} />
<div class="ob-actions" bind:this={host}>
  <Button aria-expanded={expanded} aria-controls={uid} onclick={toggle}
    disabled={!actions.some(item => !item.disabled)}>{label}</Button>
  <div class="ob-menu" id={uid} role="group" aria-label={label} inert={!expanded}
    data-end={alignEnd} data-above={above}>
    {#each actions as action (action.label)}
      <button type="button" disabled={action.disabled} onclick={() => { dismiss(true); action.run(); }}>
        {action.label}
      </button>
    {/each}
  </div>
</div>
