<script module lang="ts">
  export type MenuAction = { label: string; run: () => void; disabled?: boolean };
</script>

<script lang="ts">
  import Disclosure from './internal/Disclosure.svelte';

  type Action = MenuAction;
  let { label, actions, chevron = false }: {
    label: string;
    actions: readonly Action[];
    chevron?: boolean;
  } = $props();
</script>

<Disclosure {label} {chevron} actionMenu disabled={!actions.some(item => !item.disabled)}>
  {#snippet children(close)}
    {#each actions as action (action.label)}
      <button type="button" disabled={action.disabled} onclick={() => { close(); action.run(); }}>
        {action.label}
      </button>
    {/each}
  {/snippet}
</Disclosure>
