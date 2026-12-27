<script lang="ts">
  import { tick } from 'svelte';
  import { touchPress } from './interactions.js';
  import { tabMotion } from './momentum.js';

  type Props = {
    label: string;
    count: number;
    page?: number;
  };
  const uid = $props.id();
  let { label, count, page = $bindable() }: Props = $props();
  const total = $derived(Number.isFinite(count)
    ? Math.max(0, Math.min(Math.trunc(count), Number.MAX_SAFE_INTEGER)) : 0);
  const current = $derived(page !== undefined && Number.isFinite(page)
    ? Math.max(1, Math.min(Math.trunc(page), total)) : 1);
  const windowed = $derived(total > 5);
  const pages = $derived.by(() => {
    if (!windowed) return Array.from({ length: total }, (_, i) => i + 1);
    const first = Math.max(1, Math.min(current - 1, total - 2));
    // Keep the full page number legible when a neighbor would need four digits.
    if (first + 2 >= 1000) return [current];
    return [first, first + 1, first + 2];
  });
  const index = $derived(pages.indexOf(current) + (windowed ? 1 : 0));

  // Rendering uses the normalized value even before the client updates the binding.
  $effect(() => {
    if (page !== current) page = current;
  });

  // Keep focus in the group if a changed window or count removes the focused button.
  function preserveFocus(track: HTMLDivElement) {
    $effect.pre(() => {
      if (!pages.length) return;
      const focused = track.querySelector('button:focus');
      if (!focused) return;
      tick().then(() => {
        if (track.isConnected && !focused.isConnected && document.activeElement === document.body) {
          track.querySelector<HTMLButtonElement>('[aria-current="page"]')?.focus();
        }
      });
    });
  }
</script>

{#if total > 0}
  {#if windowed}
    <span hidden id="{uid}-position">Page {current} of {total}</span>
  {/if}
  <div role="group" aria-label={label} class="ob-track ob-pagination"
    use:tabMotion={index} style:--ob-current={index} {@attach preserveFocus}>
    {#if windowed}
      <button type="button" aria-label="Previous page" aria-describedby="{uid}-position"
        aria-disabled={current === 1} onclick={() => { if (current > 1) page = current - 1; }} {@attach touchPress}>
        <span>‹</span>
      </button>
    {/if}
    {#each pages as number (number)}
      <button type="button" aria-label="Page {number}" aria-current={current === number ? 'page' : undefined}
        onclick={() => page = number} {@attach touchPress}>
        <span>
          {#each String(number).match(/.{1,3}/g) as digits, i (i)}
            {#if i}<wbr />{/if}{digits}
          {/each}
        </span>
      </button>
    {/each}
    {#if windowed}
      <button type="button" aria-label="Next page" aria-describedby="{uid}-position"
        aria-disabled={current === total} onclick={() => { if (current < total) page = current + 1; }} {@attach touchPress}>
        <span>›</span>
      </button>
    {/if}
  </div>
{/if}
