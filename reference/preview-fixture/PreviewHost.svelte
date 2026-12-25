<script lang="ts">
  import { onMount } from 'svelte';
  import { PreviewShell, isPreviewView, type PreviewView } from '@chrisjobando/obando-ui/preview';

  const params = new URLSearchParams(location.search);
  const iframe = params.has('iframe');
  const bridge = params.has('bridge');
  const noTools = params.has('plain');
  const fixture = crypto.randomUUID();
  let mode = $state<PreviewView>('desktop');
  let ready = $state(false);
  let draft = $state('');
  let profile = $state('Guest');

  onMount(() => {
    const saved = sessionStorage.getItem('fixture-preview-mode');
    if (isPreviewView(saved)) mode = saved;
    ready = true;
  });
  $effect(() => {
    if (ready) sessionStorage.setItem('fixture-preview-mode', mode);
  });
</script>

{#snippet demoTools()}
  {#if !bridge}
    <label>Profile <select aria-label="Profile" bind:value={profile}><option>Guest</option><option>Trainer</option></select></label>
    <button type="button" onclick={() => draft = 'Fixture draft'}>Load fixture</button>
    <label>Unsent note <input aria-label="Unsent note" placeholder="Keep this draft" /></label>
  {/if}
{/snippet}

<PreviewShell bind:mode tools={noTools ? undefined : demoTools}>
  {#snippet children(viewport)}
    {#if iframe}
      <iframe data-preview-frame title="Fixture app" name="fixture-app" src="./app.html"></iframe>
    {:else}
      <div data-preview-frame>
        <div class="scrollport">
          <header><a href="#notes">Notes</a></header>
          <main data-fixture={fixture}>
            <h1>Fixture app</h1>
            <label>Draft <input aria-label="Draft" bind:value={draft} /></label>
            <p>Profile: {profile}</p>
            <output aria-label="App viewport">{viewport.width} × {viewport.height}</output>
          </main>
        </div>
      </div>
    {/if}
  {/snippet}
</PreviewShell>

<style>
  :global(body) { margin: 0; }
  label { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
  input, select, button { box-sizing: border-box; max-width: 100%; min-height: 36px; font: inherit; }
  select { min-height: 44px; }
  [data-preview-frame], .scrollport { width: 100%; height: 100%; }
  .scrollport { overflow: auto; container: app / inline-size; }
  main { display: grid; align-content: start; gap: 16px; padding: 24px; }
</style>
