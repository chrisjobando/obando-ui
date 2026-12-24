<script lang="ts">
  import { ActionMenu } from '@chrisjobando/obando-ui/svelte';

  let sort = $state('Recent');
  const actions = [
    { label: 'Most recent', run: () => sort = 'Recent' },
    { label: 'Alphabetical', run: () => sort = 'Alphabetical' }
  ];
</script>

<div class="ob-cluster">
  <ActionMenu label="Sort by" {actions} chevron />
  <span role="status">Order: {sort}</span>
</div>
