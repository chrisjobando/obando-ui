<script lang="ts">
  import dark from '../brand/glasses-dark.svg';
  import source from '../brand/glasses-light.svg?raw';

  const palettes = [
    { name: 'Ink violet', rim: '#60398e' },
    { name: 'Deep teal', rim: '#16625f' },
    { name: 'Indigo', rim: '#394895' },
    { name: 'Aubergine', rim: '#63385f' },
    { name: 'Antique gold', rim: '#956616' },
    { name: 'Midnight blue', rim: '#223858' },
    { name: 'Warm bronze', rim: '#855326' },
    { name: 'Graphite', rim: '#242a3b' }
  ];
  const wires = [
    { name: 'Original', color: '#34314c' },
    { name: 'Pewter', color: '#858296' },
    { name: 'Silver', color: '#a19bac' },
    { name: 'Mist', color: '#b5aebd' }
  ];
  let rim = $state(palettes[0].rim);
  let frame = $state(wires[1].color);
  const choice = $derived(palettes.find(p => p.rim === rim));
  function preview(wire: string, rims = rim) {
    return 'data:image/svg+xml,' + encodeURIComponent(source.replaceAll('#60398e', rims).replaceAll('#858296', wire));
  }
</script>

{#snippet sample(label: string, src: string)}
  <div class="sample">
    <strong>{label}</strong>
    <img src={src} alt={label} width="168" height="73" />
    <div class="masthead">
      <img src={src} alt="" width="64" height="28" />
      Obando UI
    </div>
  </div>
{/snippet}

<section class="experiment-panel" aria-label="Logo comparison">
  <div class="previews">
    {@render sample('Previous · Garnet', preview('#101116', '#701f2b'))}
    {@render sample(choice?.name ?? 'Custom', preview(frame))}
  </div>
  <div>
    <h3>Wire contrast</h3>
    <p class="experiment-note">Keep the C and O fixed. Compare the thin line across the opening of the C.</p>
  </div>
  <div class="wires" role="group" aria-label="Wire contrast">
    {#each wires as wire (wire.color)}
      <button type="button" aria-pressed={frame === wire.color} onclick={() => frame = wire.color}>
        <img src={preview(wire.color)} alt="" width="84" height="36" />
        {wire.name}
      </button>
    {/each}
  </div>
  <h3>Rim colors</h3>
  <div class="palettes" role="group" aria-label="Frame palettes">
    {#each palettes as palette (palette.name)}
      <button type="button" aria-pressed={choice === palette}
        onclick={() => rim = palette.rim}>
        <span aria-hidden="true" style:background={palette.rim} style:border-color={frame}></span>
        {palette.name}
      </button>
    {/each}
  </div>
  <div class="colors">
    <label><input type="color" bind:value={rim} /> Rims <code>{rim}</code></label>
    <label><input type="color" bind:value={frame} /> Bridge and frame <code>{frame}</code></label>
  </div>
  <div class="dark-sample">
    <img src={dark} alt="" width="80" height="35" />
    Dark mode · unchanged
  </div>
</section>

<style>
  .previews, .palettes, .wires { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .wires button { flex-direction: column; color: #242a3b; background: #f6f6f2; padding: 10px; }
  .wires button:hover { background: #fffefa; }
  .wires button[aria-pressed=true] { background: #f6f6f2; box-shadow: inset 0 0 0 2px #60398e; }
  .sample {
    display: grid; justify-items: center; gap: 20px; padding: 18px 8px;
    color: #242a3b; background: #f6f6f2; border: 1px solid #c9cbd1; border-radius: 10px;
  }
  img { max-width: 100%; height: auto; }
  .masthead, .dark-sample, button, label, .colors { display: flex; align-items: center; gap: 8px; }
  .masthead { font: 600 18px var(--ob-heading); }
  .dark-sample { background: #171d2b; color: #f0f1f5; border-radius: 10px; padding: 14px; justify-content: center; }
  button, label, input { cursor: pointer; }
  button {
    background: transparent; color: var(--ob-text); border: 1px solid transparent; border-radius: 8px;
    min-height: 44px; padding: 6px 8px; text-align: start; font-size: 14px;
  }
  button:hover, button[aria-pressed=true] { background: var(--ob-bg); }
  button[aria-pressed=true] { font-weight: 600; border-color: var(--ob-focus); }
  button span { flex: none; width: 22px; height: 22px; border: 5px solid; border-radius: 50%; }
  .colors { flex-wrap: wrap; gap: 8px 24px; }
  label { min-height: 44px; flex-wrap: wrap; }
  input { width: 44px; height: 36px; }
  @media (min-width: 760px) { .palettes, .wires { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  @media (max-width: 480px) {
    .sample { padding: 12px 4px; gap: 12px; font-size: 12px; }
    .masthead { font-size: 13px; gap: 4px; }
    .masthead img { width: 40px; }
    button { font-size: 12px; padding-inline: 4px; gap: 4px; }
  }
</style>
