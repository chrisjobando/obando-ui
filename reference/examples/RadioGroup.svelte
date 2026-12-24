<script lang="ts">
  import { RadioGroup } from '@chrisjobando/obando-ui/svelte';

  let value = $state('weekly');
  let theme = $state('system');
  let accent = $state('teal');
  const options = [
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'monthly', label: 'Monthly', disabled: true }
  ];
</script>

{#snippet system()}
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="2" stroke-linecap="round">
    <rect x="2" y="3" width="20" height="14" rx="2" />
    <path d="M8 21h8m-4-4v4" />
  </svg>
{/snippet}

{#snippet light()}
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="2" stroke-linecap="round">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
  </svg>
{/snippet}

{#snippet dark()}
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="2" stroke-linejoin="round">
    <path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z" />
  </svg>
{/snippet}

{#snippet teal()}
  <svg aria-hidden="true" width="12" height="12"><circle cx="6" cy="6" r="6" fill="teal" /></svg>
  Teal
{/snippet}

{#snippet indigo()}
  <svg aria-hidden="true" width="12" height="12"><circle cx="6" cy="6" r="6" fill="indigo" /></svg>
  Indigo
{/snippet}

<div class="ob-stack">
  <RadioGroup name="frequency" label="Digest frequency" {options} bind:value />
  <RadioGroup name="theme" label="Theme preference" segmented bind:value={theme}
    options={[
      { value: 'system', label: 'System', content: system },
      { value: 'light', label: 'Light', content: light },
      { value: 'dark', label: 'Dark', content: dark }
    ]} />
  <RadioGroup name="accent" label="Accent color" bind:value={accent}
    options={[
      { value: 'teal', label: 'Teal', content: teal },
      { value: 'indigo', label: 'Indigo', content: indigo }
    ]} />
</div>
