<script lang="ts">
  import { Button, Tooltip } from '@chrisjobando/obando-ui/svelte';

  const uid = $props.id();
  let expanded = $state(false);
</script>

<div class="ob-cluster">
  <Tooltip text="Renew each book up to twice.">
    {#snippet trigger(describe)}
      <Button {@attach describe} variant="secondary" aria-expanded={expanded} aria-controls={uid}
        onclick={() => expanded = !expanded}>Renewal limit</Button>
    {/snippet}
  </Tooltip>
  <span id={uid} hidden={!expanded}>1 renewal left.</span>
</div>
