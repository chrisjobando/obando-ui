<script lang="ts">
  import { Select } from '@chrisjobando/obando-ui/svelte';
  import { selectionMotion } from '@chrisjobando/obando-ui/refined';

  let value = $state('all');
  const options = [
    { label: 'All types', value: 'all' },
    { label: 'Documents', value: 'docs' },
    { label: 'Images', value: 'images' }
  ];
</script>

<div class="ob-stack">
  <Select label="File type" name="type" {options} bind:value {@attach selectionMotion} />
  <span>Selected value: {value}</span>
</div>
