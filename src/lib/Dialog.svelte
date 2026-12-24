<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLDialogAttributes } from 'svelte/elements';

  type Props = Pick<HTMLDialogAttributes, 'oncancel' | 'onclose'> & {
    title: string;
    open?: boolean;
    element?: HTMLDialogElement;
    children: Snippet;
    placement?: 'center' | 'end';
  };
  const uid = $props.id();
  let { title, open = $bindable(false), element = $bindable(), children, placement = 'center',
    oncancel, onclose }: Props = $props();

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
  <div class="ob-dialog-heading">
    <h2 id={uid}>{title}</h2>
    <button type="button" class="ob-button" data-variant="secondary" onclick={() => open = false}>Close</button>
  </div>
  {@render children()}
</dialog>
