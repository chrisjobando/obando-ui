<script lang="ts">
  import { LinkCard } from '@chrisjobando/obando-ui/svelte';

  type Card = { href: string; title: string; text: string };
  type Group = { heading?: string; cards: Card[] };
  type Props = { id: string; title: string; description: string; groups: Group[] };
  let { id, title, description, groups }: Props = $props();
</script>

{#snippet cards(items: Card[])}
  <div class="ob-cards overview-cards">
    {#each items as card (card.href)}
      <LinkCard href={card.href}><strong>{card.title}</strong> {card.text}</LinkCard>
    {/each}
  </div>
{/snippet}

<h1 {id} tabindex="-1">{title}</h1>
<p class="description">{description}</p>
<!-- The sidebar already has a region per group, so these stay plain groups under headings. -->
{#each groups as group, index (group.heading ?? index)}
  <div class="overview-group">
    {#if group.heading}
      <h2>{group.heading} <span class="index-count">{group.cards.length}</span></h2>
    {/if}
    {@render cards(group.cards)}
  </div>
{/each}
