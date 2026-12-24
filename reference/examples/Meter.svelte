<script lang="ts">
  import { Button, Meter } from '@chrisjobando/obando-ui/svelte';

  let value = $state(65);
</script>

<div class="ob-stack">
  <Meter label="Storage used" min={0} max={100} unit="%" {value} />
  <Button disabled={value === 0} onclick={() => value = Math.max(0, value - 10)}>
    Free up space
  </Button>
</div>
