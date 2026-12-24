<script lang="ts">
  import { Slider } from '@chrisjobando/obando-ui/svelte';

  let value = $state(40);
</script>

<Slider label="Volume" name="volume" min={0} max={100} step={5} unit="%" bind:value />
