<script lang="ts">
  import { Carousel } from '@chrisjobando/obando-ui/svelte';

  let index = $state(0);
  const slides = [
    { label: 'The Secret Garden', content: garden },
    { label: 'Treasure Island', content: island },
    { label: 'Little Women', content: women },
    { label: 'Jane Eyre', content: jane },
    { label: 'The Time Machine', content: timeMachine }
  ];
</script>

{#snippet garden()}
  <p class="ob-caption">The Secret Garden</p>
{/snippet}

{#snippet island()}
  <p class="ob-caption">Treasure Island</p>
{/snippet}

{#snippet women()}
  <p class="ob-caption">Little Women</p>
{/snippet}

{#snippet jane()}
  <p class="ob-caption">Jane Eyre</p>
{/snippet}

{#snippet timeMachine()}
  <p class="ob-caption">The Time Machine</p>
{/snippet}

<div class="ob-stack">
  <Carousel label="Featured books" {slides} bind:index />
</div>
