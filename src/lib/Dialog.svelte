<script lang="ts">
  import type { Snippet } from 'svelte';

  const uid = $props.id();
  let { title, open = $bindable(false), children, placement = 'center' }: {
    title: string;
    open?: boolean;
    children: Snippet;
    placement?: 'center' | 'end';
  } = $props();
  let element: HTMLDialogElement;

  $effect(() => {
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  });
</script>

<dialog bind:this={element} aria-labelledby={uid} class="ob-dialog" data-placement={placement}
  onclose={event => { if (!event.currentTarget.open) open = false; }}>
  <div class="ob-dialog-heading">
    <h2 id={uid}>{title}</h2>
    <button type="button" class="ob-button" data-variant="secondary" onclick={() => open = false}>Close</button>
  </div>
  {@render children()}
</dialog>
