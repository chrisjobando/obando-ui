<script lang="ts">
  import Checkbox from '../src/lib/Checkbox.svelte';
  import RadioGroup from '../src/lib/RadioGroup.svelte';
  import Switch from '../src/lib/Switch.svelte';

  let { kind, weighted = false }: { kind?: 'segments' | 'switch'; weighted?: boolean } = $props();
  const uid = $props.id();
  const sizes = ['Small', 'Medium', 'Large'].map(label => ({ label, value: label }));
  let follow = $state(true);
  const enabled = $derived(kind !== undefined || follow);
  let bold = $state(false);
  let size = $state('Medium');
</script>

{#if !kind}
  <div class="heading">
    <h3>Drag controls</h3>
    <Checkbox label="Follow drag" bind:checked={follow} />
  </div>
  <p class="hint">Slide either setting and lift to apply. Turn off “Follow drag” to compare with taps.</p>
{/if}

<div class="preferences" role="group" aria-label="Reading preferences"
  data-ob-drag={enabled ? undefined : 'off'} data-ob-weight={kind && weighted ? undefined : 'off'}>
  {#if kind !== 'segments'}
    <Switch label="Bold text" bind:checked={bold} />
  {/if}
  {#if kind !== 'switch'}
    <RadioGroup label="Text size" name="{uid}-size" segmented options={sizes} bind:value={size} />
  {/if}
</div>
<p class="sample" data-bold={kind !== 'segments' && bold} data-size={kind === 'switch' ? 'Medium' : size}>
  The tide turned at dusk.
</p>

<style>
  .heading, .preferences {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--ob-space-2) var(--ob-space-4);
  }
  .heading { justify-content: space-between; }
  .hint { color: var(--ob-muted); font-size: .875rem; text-wrap: pretty; }
  .preferences {
    align-items: end;
    margin-block-start: var(--ob-gap);
    padding-block: var(--ob-gap) var(--ob-space-4);
    border-block: 1px solid var(--ob-surface-line);
  }
  .preferences :global(.ob-radios) { flex: 1 1 15rem; }
  .preferences :global(.ob-segments) { display: grid; }
  .preferences :global(.ob-segments > label), .preferences :global(.ob-segment-ink > span) {
    min-height: 44px;
    padding-inline: var(--ob-space-2);
  }
  .sample { padding-block-start: var(--ob-gap); font-size: 1rem; line-height: 1.875rem; }
  .sample[data-bold=true] { font-weight: 700; }
  .sample[data-size=Small] { font-size: .875rem; }
  .sample[data-size=Large] { font-size: 1.25rem; }
</style>
