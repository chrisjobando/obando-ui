<script lang="ts" generics="Item extends { id: string | number; label: string }">
  import { tick, type Snippet } from 'svelte';
  import { flip } from 'svelte/animate';
  import { touchPress } from './interactions.js';
  import { motionTransition } from './internal/transition.js';
  import { reorderMotion } from './reorder.js';

  let { label, items = $bindable(), itemContent }: {
    label: string;
    items: Item[];
    itemContent?: Snippet<[Item, number]>;
  } = $props();
  const uid = $props.id();
  let list: HTMLOListElement;
  let status = $state('');
  let suppressFlip = false;

  function refinedFlip(node: Element, bounds: Parameters<typeof flip>[1]) {
    if (suppressFlip) return { duration: 0 };
    const rate = Number(getComputedStyle(node).getPropertyValue('--ob-momentum'));
    return rate > 0 ? motionTransition(node, flip(node, bounds, { duration: 160 * rate })) : { duration: 0 };
  }

  async function moveItem(from: number, to: number) {
    // Pointer capture ends synchronously, even when the drop still suppresses FLIP.
    if (list.hasAttribute('data-dragging')) return;
    if (from === to || from < 0 || from >= items.length || to < 0 || to >= items.length) return;

    const focused = list.querySelector<HTMLButtonElement>('button:focus');
    const next = [...items];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    items = next;
    status = `${item.label} moved to position ${to + 1} of ${next.length}.`;

    // Moving a keyed row can detach the focused button. Don't override a new focus target.
    await tick();
    if (focused && focused.ownerDocument.activeElement === focused.ownerDocument.body) {
      focused.focus({ preventScroll: true });
    }
  }

  function moveByKey(event: KeyboardEvent, index: number) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    void moveItem(index, index + (event.key === 'ArrowUp' ? -1 : 1));
  }
</script>

<span id={uid} hidden>Use the up and down arrow keys to move this item.</span>
<ol class="ob-order" aria-label={label} {@attach node => { list = node; }}
  use:reorderMotion={{ move: moveItem, dragging: (active: boolean) => { suppressFlip = active; } }}>
  {#each items as item, i (item.id)}
    <li animate:refinedFlip>
      <button type="button" class="ob-grip" aria-label="Move {item.label}" aria-describedby={uid}
        onkeydown={event => moveByKey(event, i)} {@attach touchPress}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="currentColor">
          <circle cx="6" cy="4" r="1.5" /><circle cx="12" cy="4" r="1.5" />
          <circle cx="6" cy="9" r="1.5" /><circle cx="12" cy="9" r="1.5" />
          <circle cx="6" cy="14" r="1.5" /><circle cx="12" cy="14" r="1.5" />
        </svg>
      </button>
      {#if itemContent}
        <div class="ob-order-content">{@render itemContent(item, i)}</div>
      {:else}
        <span>{item.label}</span>
      {/if}
      <button type="button" aria-label="Move {item.label} up" aria-disabled={i === 0}
        onclick={() => moveItem(i, i - 1)} {@attach touchPress}><span aria-hidden="true">↑</span></button>
      <button type="button" aria-label="Move {item.label} down" aria-disabled={i === items.length - 1}
        onclick={() => moveItem(i, i + 1)} {@attach touchPress}><span aria-hidden="true">↓</span></button>
    </li>
  {/each}
</ol>
<span class="ob-order-status" role="status" aria-atomic="true">{status}</span>
