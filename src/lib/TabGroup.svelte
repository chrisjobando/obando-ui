<script lang="ts">
  import { tick, type Snippet } from 'svelte';
  import Badge from './Badge.svelte';
  import type { BadgeValue } from './badge.js';
  import { tabMotion } from './momentum.js';

  type Props = {
    label: string;
    tabs: readonly { value: string; label: string; badge?: BadgeValue; disabled?: boolean; content: Snippet }[];
    value?: string;
  };
  const uid = $props.id();
  let { label, tabs, value = $bindable() }: Props = $props();
  const enabled = $derived(tabs.map((_, i) => i).filter(i => !tabs[i].disabled));
  const active = $derived(enabled.find(i => tabs[i].value === value) ?? enabled[0] ?? -1);

  async function navigate(event: KeyboardEvent & { currentTarget: HTMLButtonElement }, index: number) {
    if (!enabled.length) return;
    let next: number;
    switch (event.key) {
      case 'Home': next = enabled[0]; break;
      case 'End': next = enabled[enabled.length - 1]; break;
      case 'ArrowLeft':
      case 'ArrowRight': {
        const rtl = event.currentTarget.matches(':dir(rtl)');
        const direction = (event.key === 'ArrowRight') !== rtl ? 1 : -1;
        next = enabled[(enabled.indexOf(index) + direction + enabled.length) % enabled.length];
        break;
      }
      default: return;
    }
    event.preventDefault();
    value = tabs[next].value;
    await tick();
    document.getElementById(`${uid}-tab-${next}`)?.focus();
  }
</script>

<div role="tablist" class="ob-tabs" aria-label={label} use:tabMotion={active}
  style:--ob-tab-count={tabs.length} style:--ob-active-tab={active}>
  {#each tabs as tab, i (tab.value)}
    {#snippet tabLabel()}
      {#if tab.badge}
        <span class="ob-badged-label">{tab.label} <Badge {...tab.badge} /></span>
      {:else}
        {tab.label}
      {/if}
    {/snippet}
    <button type="button" role="tab" id="{uid}-tab-{i}" aria-controls="{uid}-panel-{i}"
      aria-selected={active === i} tabindex={active === i ? 0 : -1} disabled={tab.disabled}
      onclick={() => value = tab.value} onkeydown={event => navigate(event, i)}>
      {@render tabLabel()}
      <span aria-hidden="true" style:--ob-tab-index={i}>{@render tabLabel()}</span>
    </button>
  {/each}
</div>
{#each tabs as tab, i (tab.value)}
  <div class="ob-tab-panel" role="tabpanel" id="{uid}-panel-{i}" aria-labelledby="{uid}-tab-{i}"
    tabindex="0" hidden={active !== i}>
    {@render tab.content()}
  </div>
{/each}
