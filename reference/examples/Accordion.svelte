<script lang="ts">
  import { Accordion } from '@chrisjobando/obando-ui/svelte';

  let open = $state<string>();
  const renewalLabel = 'Can I renew a loan?';
  const renewalCaption = 'Check for holds';
  const items = [
    { id: 'duration', label: 'How long can I keep a book?', content: duration },
    { id: 'renewal', label: `${renewalLabel} ${renewalCaption}`, summary: renewalSummary, content: renewal }
  ];
</script>

{#snippet duration()}
  <p>Each loan lasts 21 days.</p>
{/snippet}

{#snippet renewalSummary()}
  <strong>{renewalLabel}</strong>
  <span class="ob-caption">{renewalCaption}</span>
{/snippet}

{#snippet renewal()}
  <p>Yes, unless another reader has placed a hold.</p>
{/snippet}

<Accordion {items} bind:open />
