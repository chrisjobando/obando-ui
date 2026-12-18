<script lang="ts">
  import { SelectableRow } from '@chrisjobando/obando-ui/svelte';

  let selected = $state(false);
</script>

<SelectableRow {selected} onclick={() => selected = !selected}>
  Include the project summary
</SelectableRow>
