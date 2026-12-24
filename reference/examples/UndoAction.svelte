<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import { lift, Notice, Switch, UndoAction } from '@chrisjobando/obando-ui/svelte';

  const books = ['The Secret Garden', 'Treasure Island', 'Little Women'];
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
  <strong>{book}</strong> will leave Weekend reading. Your bookmark will be kept.
{/snippet}

<div class="ob-stack">
  <Switch label="Confirm first" bind:checked={confirmFirst} disabled={phase === 'grace'} />
  <div class="ob-cluster">
    <strong>{book}</strong>
    <UndoAction {phase} {deadline} confirmation={confirmFirst ? consequences : undefined}
      onremove={remove} onundo={undo} onexpire={() => phase = 'expired'} onaddback={() => phase = 'restored'} />
  </div>
  <Notice kind={phase === 'restored' ? 'success' : 'info'}>
    {#if phase === 'grace'}
      Removed {book}. You have 10 seconds to undo.
    {:else if phase === 'expired'}
      Undo expired. You can still add {book} back to the list.
    {:else if phase === 'confirmed'}
      Removed {book}. Your bookmark is saved.
    {:else if phase === 'restored'}
      Restored {book} to Weekend reading.
    {:else}
      {confirmFirst ? 'Review the removal before it takes effect.' : 'You can undo removal for 10 seconds.'}
    {/if}
  </Notice>
  <strong>Weekend reading</strong>
  <ul aria-label="Weekend reading">
    {#each list as title (title)}
      <li transition:lift>{title}</li>
    {/each}
  </ul>
</div>

<style>
  ul { list-style: none; padding: 0; margin: 0; }
  li { padding-block: var(--ob-space-2); border-top: 1px solid var(--ob-line); }
</style>
