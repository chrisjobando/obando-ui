<script lang="ts">
  import { tabMotion } from './momentum.js';

  type Props = {
    label: string;
    steps: readonly string[];
    index?: number;
  };
  let { label, steps, index: selected = $bindable() }: Props = $props();
  const count = $derived(steps?.length ?? 0);
  const index = $derived(selected !== undefined && Number.isFinite(selected)
    ? Math.max(0, Math.min(Math.trunc(selected), count - 1)) : 0);

  // Keep the parent binding in range when the collection shrinks.
  $effect(() => {
    if (selected !== index) selected = index;
  });
</script>

{#if count}
  <div class="ob-track ob-stepper" role="group" aria-label={label}
    use:tabMotion={index} style:--ob-current={index} style:--ob-count={count}>
    {#each steps as name, i (i)}
      <button type="button" aria-pressed={index === i} onclick={() => selected = i}>
        <span class="ob-step-dot" aria-hidden="true"></span>{name}
      </button>
    {/each}
  </div>
{/if}
