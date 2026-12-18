<script lang="ts">
  import { Switch } from '@chrisjobando/obando-ui/svelte';

  let checked = $state(true);
</script>

<div class="ob-stack">
  <Switch label="Show summary" bind:checked />
  {#if checked}
    <span>Three entries updated today.</span>
  {/if}
</div>
