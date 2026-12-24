<script lang="ts">
  import { Button, DrillDown } from '@chrisjobando/obando-ui/svelte';

  type Entry = { id: string; label: string; children?: Entry[]; author?: string; page?: number };
  const library: Entry = {
    id: 'library', label: 'Library', children: [
      { id: 'classics', label: 'Classics', children: [
        { id: 'jane-eyre', label: 'Jane Eyre', author: 'Charlotte Brontë', page: 84 },
        { id: 'persuasion', label: 'Persuasion', author: 'Jane Austen', page: 32 }
      ] },
      { id: 'mystery', label: 'Mystery', children: [
        { id: 'moonstone', label: 'The Moonstone', author: 'Wilkie Collins', page: 57 },
        { id: 'study', label: 'A Study in Scarlet', author: 'Arthur Conan Doyle', page: 16 }
      ] }
    ]
  };

  let path = $state.raw<readonly Entry[]>([library]);
  const current = $derived(path[path.length - 1]);
</script>

<DrillDown label="Library breadcrumb" {path} onnavigate={(index) => path = path.slice(0, index + 1)}>
  {#snippet summary()}
    <span class="ob-caption">{current.author ?? (path.length === 1 ? 'Choose a shelf' : 'Choose a book')}</span>
  {/snippet}

  {#if current.children}
    <div class="ob-stack">
      {#each current.children as child (child.id)}
        <Button variant="secondary" data-drill-id={child.id} onclick={() => path = [...path, child]}>
          {child.label}
        </Button>
      {/each}
    </div>
  {:else}
    <p>Bookmark: page {current.page}</p>
  {/if}
</DrillDown>
