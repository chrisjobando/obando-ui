<script lang="ts">
  import { Button, Checkbox, Drawer } from '@chrisjobando/obando-ui/svelte';

  let open = $state(false);
  let keepOpen = $state(false);
  let status = $state('');
</script>

<div class="ob-cluster">
  <Button onclick={() => { status = ''; open = true; }}>View details</Button>
  <span role="status">{status}</span>
</div>
<Drawer title="File details" bind:open
  oncancel={event => { if (keepOpen) event.preventDefault(); }}
  onclose={() => { keepOpen = false; status = 'Details closed'; }}>
  <div class="ob-stack">
    <strong>Field studies</strong>
    <span>Image · 8.6 MB</span>
    <Checkbox label="Keep open on Escape" bind:checked={keepOpen} />
    <Button variant="secondary" onclick={() => open = false}>Back to files</Button>
  </div>
</Drawer>
