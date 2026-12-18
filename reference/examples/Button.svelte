<script lang="ts">
  import { Button } from '@chrisjobando/obando-ui/svelte';

  let count = $state(0);
</script>

<div class="ob-cluster">
  <Button onclick={() => count++}>Add one</Button>
  <Button variant="secondary" disabled={!count} onclick={() => count = 0}>
    Clear
  </Button>
  <span role="status">Count: {count}</span>
</div>
