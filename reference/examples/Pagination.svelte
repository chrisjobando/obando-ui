<script lang="ts">
  import { Pagination } from '@chrisjobando/obando-ui/svelte';

  let page = $state(1);
</script>

<Pagination label="Pages" count={5} bind:page />
