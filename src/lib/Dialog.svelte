<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLDialogAttributes } from 'svelte/elements';
  import { touchPress } from './interactions.js';

  type Props = Pick<HTMLDialogAttributes, 'oncancel' | 'onclose'> & {
    title: string;
    open?: boolean;
    element?: HTMLDialogElement;
    children: Snippet;
    placement?: 'center' | 'end' | 'adaptive';
    closeIcon?: boolean;
  };
  const uid = $props.id();
  let { title, open = $bindable(false), element = $bindable(), children, placement = 'center',
    closeIcon = false, oncancel, onclose }: Props = $props();

  function expose(node: HTMLDialogElement) {
    element = node;
    return () => { element = undefined; };
  }

  function syncOpen(node: HTMLDialogElement) {
    if (open && !node.open) node.showModal();
    if (!open && node.open) node.close();
  }
</script>

<dialog {@attach expose} {@attach syncOpen} aria-labelledby={uid} class="ob-dialog" data-placement={placement}
  {oncancel} onclose={event => {
    // A queued close event can arrive after the dialog has reopened.
    if (event.currentTarget.open) return;
    open = false;
    onclose?.(event);
  }}>
  <div class="ob-dialog-heading" data-close-icon={closeIcon || undefined}>
    <h2 id={uid}>{title}</h2>
    <button type="button" class="ob-button" data-variant="secondary" onclick={() => open = false}
      aria-label={closeIcon ? 'Close' : undefined} {@attach touchPress}>
      {#if closeIcon}
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      {:else}Close{/if}
    </button>
  </div>
  {@render children()}
</dialog>
