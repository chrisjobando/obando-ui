<script lang="ts">
  import { tick } from 'svelte';
  import Badge from '../src/lib/Badge.svelte';
  import Button from '../src/lib/Button.svelte';
  import ReorderableList from '../src/lib/ReorderableList.svelte';

  const uid = $props.id();
  let items = $state.raw([
    { id: 'leaf', label: 'Mossfin', type: 'Grass', note: 'Roots in place to shield the team from heavy hits.' },
    { id: 'flame', label: 'Emberkit', type: 'Fire', taken: true, note: 'Strikes first and leaves a trail of sparks on retreat.' },
    { id: 'bolt', label: 'Voltwing', type: 'Electric', note: 'Stuns fast opponents so slower teammates can move first.' }
  ]);
  let preview = $state<string>();
  let study: HTMLDivElement;

  async function remove(index: number) {
    if (preview === items[index].id) preview = undefined;
    items = items.filter((_, i) => i !== index);
    await tick();
    const buttons = study.querySelectorAll<HTMLButtonElement>('[data-remove]');
    const next = buttons[index] ?? buttons[index - 1] ?? study.querySelector<HTMLElement>('.empty');
    next?.focus();
  }
</script>

<div class="shortlist" {@attach node => { study = node; }}>
  {#if items.length}
    <ReorderableList label="Draft shortlist" bind:items>
      {#snippet itemContent(item, index)}
        {@const details = `${uid}-${item.id}`}
        {@const expanded = preview === item.id}
        <div class="pick">
          <span class="portrait" data-kind={item.id} aria-hidden="true"></span>
          <div class="identity">
            <strong>{item.label}</strong>
            {#if item.taken}
              <Badge label="Taken" />
            {:else}
              <small>{item.type}</small>
            {/if}
          </div>
          <div class="actions">
            <Button variant="secondary" aria-label="Preview {item.label}" title="Preview"
              aria-expanded={expanded} aria-controls={details} onclick={() => preview = expanded ? undefined : item.id}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M2 12Q12-4 22 12Q12 28 2 12Z" /><circle cx="12" cy="12" r="3.25" />
              </svg>
            </Button>
            <Button variant="secondary" aria-label="Remove {item.label}" title="Remove" data-remove
              onclick={() => remove(index)}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7" />
              </svg>
            </Button>
          </div>
        </div>
        <p id={details} hidden={!expanded}><strong>Pick {index + 1} · {item.type}</strong> — {item.note}</p>
      {/snippet}
    </ReorderableList>
  {:else}
    <p class="empty" role="status" tabindex="-1">Your shortlist is empty.</p>
  {/if}
</div>

<style>
  .shortlist { container-type: inline-size; }
  .pick {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: var(--ob-space-2);
    align-items: center;
    padding-block: var(--ob-space-2);
  }
  .identity { display: grid; justify-items: start; gap: var(--ob-space-1); }
  small, p { color: var(--ob-muted); }
  small { font-size: .8125rem; }
  p { margin: 0 0 var(--ob-space-3); line-height: 1.5; }
  .empty { margin: var(--ob-space-4) 0; text-align: center; }
  .empty:focus-visible { outline: 2px solid var(--ob-focus); outline-offset: var(--ob-space-1); }
  .actions { display: flex; }
  .actions :global(.ob-button) { width: 40px; padding: 0; }
  svg { display: block; }
  .portrait {
    --ink: var(--ob-success);
    position: relative;
    width: 36px;
    aspect-ratio: 1;
    border-radius: 50%;
    background: color-mix(in srgb, var(--ink) 15%, var(--ob-surface));
  }
  .portrait::before, .portrait::after {
    content: '';
    position: absolute;
    background-color: var(--ink);
  }
  .portrait::before {
    inset: 4px 10px 18px 16px;
    border-radius: 100% 0;
    rotate: 12deg;
  }
  .portrait::after {
    inset: 12px 5px 5px;
    border-radius: 55% 55% 40% 40%;
    background-image: radial-gradient(circle at 32% 48%, var(--ob-surface) 2px, transparent 2.5px),
      radial-gradient(circle at 68% 48%, var(--ob-surface) 2px, transparent 2.5px);
  }
  [data-kind=flame] { --ink: var(--ob-danger); }
  [data-kind=flame]::before {
    inset: 6px 6px 13px;
    border-radius: 0;
    rotate: none;
    clip-path: polygon(0 0, 50% 50%, 100% 0, 93% 100%, 7% 100%);
  }
  [data-kind=bolt] { --ink: var(--ob-focus); }
  [data-kind=bolt]::before {
    inset: 3px 8px 14px;
    border-radius: 0;
    rotate: none;
    clip-path: polygon(70% 0, 55% 40%, 100% 30%, 35% 100%, 45% 60%, 0 70%);
  }
  @container (width < 21rem) {
    .pick { grid-template-columns: auto minmax(0, 1fr); gap: var(--ob-space-1); padding-bottom: 0; }
    .actions { grid-column: 1 / -1; justify-content: center; }
  }
</style>
