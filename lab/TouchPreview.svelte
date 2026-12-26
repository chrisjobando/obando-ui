<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity';
  import Switch from '../src/lib/Switch.svelte';
  import PreviewShell from '../src/lib/preview/PreviewShell.svelte';

  let { setTouch }: { setTouch?: (enabled: boolean) => Promise<void> } = $props();

  const playground = new URL(window.location.href);
  playground.search = '';
  playground.hash ||= '#touch';
  const coarse = new MediaQuery('(pointer: coarse)');
  const fine = new MediaQuery('(pointer: fine)');
  const hover = new MediaQuery('(hover: hover)');

  const enabled = $derived(coarse.current && !hover.current);
  let requested = $state<boolean>();
  let failed = $state(false);
  const pending = $derived(requested !== undefined);

  async function changeTouch(next: boolean) {
    if (!setTouch || pending) return;
    requested = next;
    failed = false;
    try {
      await setTouch(next);
    } catch {
      failed = true;
    } finally {
      requested = undefined;
    }
  }
</script>

<PreviewShell mode="mobile">
  {#snippet tools()}
    {#if setTouch}
      <Switch label="Touch input" aria-disabled={pending} bind:checked={() => requested ?? enabled, changeTouch}
        onclick={event => { if (pending) event.preventDefault(); }} />
      {#if failed}<span role="alert">Could not change touch input. Try again.</span>{/if}
    {:else}
      <span>Input follows the browser. For touch, use Chrome Device Mode (F12) or <code>pnpm lab:touch</code>.</span>
    {/if}
    <span class="media" role="status">
      {#if pending}
        Switching input…
      {:else}
        {coarse.current ? 'Coarse' : fine.current ? 'Fine' : 'No'} pointer · {hover.current ? 'Hover' : 'No hover'}
      {/if}
    </span>
  {/snippet}

  <iframe title="Design playground" src={playground.href}></iframe>
</PreviewShell>

<style>
  span { font: 500 .8125rem/1.45 var(--ob-body); color: var(--ob-muted); overflow-wrap: anywhere; }
  .media { margin-inline-start: auto; }
  [role=alert] { color: var(--ob-danger); }
</style>
