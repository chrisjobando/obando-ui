<script lang="ts">
  import { Button, TextField } from '@chrisjobando/obando-ui/svelte';

  let name = $state('');
  let checked = $state(false);
  let error = $derived(checked && !name.trim() ? 'Enter a name.' : '');
</script>

<form class="ob-stack" novalidate onsubmit={(event) => {
  event.preventDefault();
  checked = true;
}}>
  <TextField label="Display name" placeholder="e.g. Alex" required bind:value={name} {error}
    hint="Use the name you want to display." oninput={() => checked = false} />
  <div class="ob-cluster">
    <Button type="submit">Check name</Button>
    <span role="status">{checked && !error ? 'Name accepted.' : ''}</span>
  </div>
</form>
