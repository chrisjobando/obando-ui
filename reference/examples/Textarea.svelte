<script lang="ts">
  import { Textarea } from '@chrisjobando/obando-ui/svelte';

  let notes = $state('');
</script>

<Textarea label="Notes" bind:value={notes} rows={3} maxlength={200}
  hint={`${200 - notes.length} characters remaining`} />
