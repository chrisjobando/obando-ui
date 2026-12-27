<script lang="ts">
  import { tick } from 'svelte';
  import { Button, TextField } from '@chrisjobando/obando-ui/svelte';

  let { choice }: { choice: string } = $props();
  const uid = $props.id();
  let name = $state('');
  let edited = $state(false);
  // Changing when errors appear clears a previous failed submit.
  let failed = $derived.by(() => { void choice; return false; });
  let saved = $state('');

  const trimmed = $derived(name.trim());
  const problem = $derived(!trimmed ? 'Enter a list name.' :
    trimmed.length < 3 ? 'Use at least 3 characters.' : '');
  const error = $derived(failed || (choice === 'typing' && edited) ? problem : '');

  function edit(next: string) {
    name = next;
    edited = true;
    saved = '';
    if (!problem) failed = false;
  }

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (problem) {
      failed = true;
      await tick();
      document.getElementById(`${uid}-name`)?.focus();
      return;
    }
    saved = trimmed;
  }
</script>

<form class="ob-stack" novalidate onsubmit={save}>
  <TextField label="List name" id="{uid}-name" name="listName" required minlength={3}
    hint="Required. Use 3 or more characters." bind:value={() => name, edit} {error} />
  <div class="ob-cluster">
    <Button type="submit">Save list</Button>
    <span role="status">{saved ? `Saved “${saved}”.` : ''}</span>
  </div>
</form>

<style>
  [role="status"] { color: var(--ob-success); overflow-wrap: anywhere; }
</style>
