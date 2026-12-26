<script lang="ts">
  import { Switch } from '@chrisjobando/obando-ui/svelte';

  let checked = $state(true);
</script>

<div class="ob-stack">
  <Switch label="Show summary" bind:checked />
  <span style:visibility={checked ? undefined : 'hidden'}>Three entries updated today.</span>
</div>
