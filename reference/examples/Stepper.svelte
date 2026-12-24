<script lang="ts">
  import { Stepper } from '@chrisjobando/obando-ui/svelte';

  let index = $state(0);
  const steps = ['Choose', 'Review', 'Borrow'];
</script>

<Stepper label="Borrow a book" {steps} bind:index />
