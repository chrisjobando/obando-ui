<script lang="ts">
  import { Checkbox } from '@chrisjobando/obando-ui/svelte';

  let checked = $state(false);
  let indeterminate = $state(true);
</script>

<div class="ob-stack">
  <Checkbox label="Select all items" bind:checked bind:indeterminate />
  <span role="status">
    {indeterminate ? 'Some selected' : checked ? 'All selected' : 'None selected'}
  </span>
</div>
