<script lang="ts">
  import { Button, Dialog } from '@chrisjobando/obando-ui/svelte';

  let open = $state(false);
  let element = $state<HTMLDialogElement>();
  let confirmed = $state(false);
</script>

<div class="ob-cluster">
  <Button onclick={() => open = true}>Review draft</Button>
  <span role="status">{confirmed ? 'Approved' : 'Awaiting review'}</span>
</div>
<Dialog title="Review draft" bind:open bind:element onclose={event => {
  if (event.currentTarget.returnValue === 'approved') confirmed = true;
  event.currentTarget.returnValue = '';
}}>
  <div class="ob-stack">
    <p>Mark this sample as approved?</p>
    <Button onclick={() => element?.close('approved')}>Approve</Button>
  </div>
</Dialog>
