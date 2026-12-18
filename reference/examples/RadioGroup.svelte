<script lang="ts">
  import { RadioGroup } from '@chrisjobando/obando-ui/svelte';

  let value = $state('weekly');
  const options = [
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'monthly', label: 'Monthly', disabled: true }
  ];
</script>

<RadioGroup name="frequency" label="Digest frequency" {options} bind:value />
