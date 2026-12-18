<script lang="ts">
  import { Button, Drawer } from '@chrisjobando/obando-ui/svelte';

  let open = $state(false);
</script>

<Button onclick={() => open = true}>View details</Button>
<Drawer title="File details" bind:open>
  <div class="ob-stack">
    <strong>Field studies</strong>
    <span>Image · 8.6 MB</span>
    <Button variant="secondary" onclick={() => open = false}>Back to files</Button>
  </div>
</Drawer>
