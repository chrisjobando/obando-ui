<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import { List, Notice, Switch, UndoAction } from '@chrisjobando/obando-ui/svelte';

  const books = [
    { id: 'garden', label: 'The Secret Garden', detail: 'Frances Hodgson Burnett' },
    { id: 'island', label: 'Treasure Island', detail: 'Robert Louis Stevenson' },
    { id: 'women', label: 'Little Women', detail: 'Louisa May Alcott' }
  ];
  const [book, ...others] = books;
  let confirmFirst = $state(false);
  let phase = $state<ComponentProps<typeof UndoAction>['phase']>('ready');
  let deadline = $state(0);
  const list = $derived(phase === 'ready' || phase === 'restored' ? books : others);

  function remove() {
    if (confirmFirst) {
      phase = 'confirmed';
    } else {
      deadline = Date.now() + 10_000;
      phase = 'grace';
    }
  }

  function undo() {
    // For a shared list, check the original removal with the server before restoring.
    if (phase === 'grace') phase = Date.now() < deadline ? 'restored' : 'expired';
  }
</script>

{#snippet consequences()}
  <strong>{book.label}</strong> will leave Weekend reading. Your bookmark will be kept.
{/snippet}

<div class="ob-stack">
  <Switch label="Confirm first" bind:checked={confirmFirst} disabled={phase === 'grace'} />
  <div class="ob-cluster">
    <strong>{book.label}</strong>
    <UndoAction {phase} {deadline} confirmation={confirmFirst ? consequences : undefined}
      onremove={remove} onundo={undo} onexpire={() => phase = 'expired'} onaddback={() => phase = 'restored'} />
  </div>
  <Notice kind={phase === 'restored' ? 'success' : 'info'}>
    {#if phase === 'grace'}
      Removed {book.label}. You have 10 seconds to undo.
    {:else if phase === 'expired'}
      Undo expired. You can still add {book.label} back to the list.
    {:else if phase === 'confirmed'}
      Removed {book.label}. Your bookmark is saved.
    {:else if phase === 'restored'}
      Restored {book.label} to Weekend reading.
    {:else}
      {confirmFirst ? 'Review the removal before it takes effect.' : 'You can undo removal for 10 seconds.'}
    {/if}
  </Notice>
  <strong>Weekend reading</strong>
  <List label="Weekend reading" items={list} liftChanges />
</div>
