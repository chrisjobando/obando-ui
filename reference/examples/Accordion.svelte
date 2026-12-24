<script lang="ts">
  import { Accordion } from '@chrisjobando/obando-ui/svelte';

  let open = $state<string>();
  const items = [
    { id: 'duration', label: 'How long can I keep a book?', content: duration },
    { id: 'renewal', label: 'Can I renew a loan?', content: renewal }
  ];
</script>

{#snippet duration()}
  <p>Each loan lasts 21 days.</p>
{/snippet}

{#snippet renewal()}
  <p>Yes, unless another reader has placed a hold.</p>
{/snippet}

<Accordion {items} bind:open />
