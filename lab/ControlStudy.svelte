<script lang="ts">
  import Button from '../src/lib/Button.svelte';
  import Checkbox from '../src/lib/Checkbox.svelte';
  import RadioGroup from '../src/lib/RadioGroup.svelte';
  import Select from '../src/lib/Select.svelte';
  import SelectableRow from '../src/lib/SelectableRow.svelte';
  import Switch from '../src/lib/Switch.svelte';
  import TextField from '../src/lib/TextField.svelte';
  import { selectionMotion } from './motion';

  let { refined }: { refined: boolean } = $props();
  const uid = $props.id();
  const sounds = ['Rain', 'Waves', 'Chimes'].map(label => ({ label, value: label }));
  const paces = ['Calm', 'Steady', 'Quick'].map(label => ({ label, value: label }));
  const defaults = [
    { name: 'Focus', sound: 'Rain', reminders: true, private: false, pace: 'Steady', volume: 45, notes: true },
    { name: 'Break', sound: 'Waves', reminders: false, private: true, pace: 'Calm', volume: 25, notes: false },
    { name: 'Review', sound: 'Chimes', reminders: true, private: true, pace: 'Quick', volume: 65, notes: true }
  ];

  function createPreset(settings: typeof defaults[number]) {
    return { ...settings, pinned: false, submitted: false, status: '' };
  }

  const presets = $state(defaults.map(createPreset));
  let active = $state(0);
  const preset = $derived(presets[active]);
  const nameError = $derived(preset.submitted && !preset.name.trim() ? 'Enter a preset name.' : undefined);

  function navigate(event: KeyboardEvent) {
    const last = defaults.length - 1;
    switch (event.key) {
      case 'ArrowLeft': active = active === 0 ? last : active - 1; break;
      case 'ArrowRight': active = active === last ? 0 : active + 1; break;
      case 'Home': active = 0; break;
      case 'End': active = last; break;
      default: return;
    }
    event.preventDefault();
    document.getElementById(`${uid}-tab-${active}`)?.focus();
  }

  function apply(event: SubmitEvent) {
    event.preventDefault();
    preset.submitted = true;
    if (nameError) {
      const input = document.getElementById(`${uid}-name`);
      if (input) {
        input.removeAttribute('data-pointer-focus');
        input.focus();
      }
      return;
    }
    preset.name = preset.name.trim();
    preset.status = `Applied ${preset.name} · ${preset.sound} at ${preset.volume}%`;
  }
</script>

<div class="study-tabs" role="tablist" aria-label="Presets"
  style:--active-tab={active} style:--tab-count={defaults.length}>
  <span class="study-indicator" aria-hidden="true"></span>
  {#each defaults as tab, i (tab.name)}
    <button type="button" class="lab-tab" role="tab" id="{uid}-tab-{i}"
      aria-selected={active === i} aria-controls="{uid}-panel-{i}" tabindex={active === i ? 0 : -1}
      onclick={() => active = i} onkeydown={navigate}>
      {tab.name}
      <span aria-hidden="true" class="study-tab-ink" style:--tab-index={i}>{tab.name}</span>
    </button>
  {/each}
</div>

{#each defaults as tab, i (tab.name)}
  <div role="tabpanel" id="{uid}-panel-{i}" aria-labelledby="{uid}-tab-{i}" hidden={active !== i}>
    {#if active === i}
      <form class="study-form" novalidate onsubmit={apply} oninput={() => preset.status = ''}>
        <div class="study-pair">
          <TextField id="{uid}-name" label="Preset name" required maxlength={40} error={nameError} bind:value={preset.name} />
          <Select label="Sound" options={sounds} bind:value={preset.sound}
            {@attach refined ? selectionMotion : undefined} />
        </div>
        <div class="study-pair">
          <Checkbox label="Reminders" bind:checked={preset.reminders} />
          <Switch label="Private" bind:checked={preset.private} />
        </div>
        <RadioGroup label="Pace" name="{uid}-pace" options={paces} bind:value={preset.pace} />
        <div class="study-range">
          <label for="{uid}-volume">Volume<output for="{uid}-volume">{preset.volume}%</output></label>
          <input type="range" id="{uid}-volume" min="0" max="100" aria-label="Volume"
            aria-valuetext="{preset.volume}%" style:--volume="{preset.volume}%" bind:value={preset.volume} />
        </div>
        <SelectableRow selected={preset.notes} aria-label="Keep notes" aria-describedby="{uid}-notes"
          onclick={() => { preset.notes = !preset.notes; preset.status = ''; }}>
          <strong>Keep notes</strong>
          <small id="{uid}-notes">Carry notes into the next session.</small>
        </SelectableRow>
        <div class="study-actions">
          <Button type="submit">Apply preset</Button>
          <Button class="study-icon" variant="secondary" aria-label="Pin preset" aria-pressed={preset.pinned}
            onclick={() => preset.pinned = !preset.pinned}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor"
              stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill={preset.pinned ? 'currentColor' : 'none'}>
              <path d="M7 3h10l-1 8 3 3v1H5v-1l3-3zM12 15v6" />
            </svg>
          </Button>
          <button type="button" class="lab-text-button"
            onclick={() => presets[active] = createPreset(tab)}>Reset</button>
        </div>
        <p class="study-status" role="status">{preset.status}</p>
      </form>
    {/if}
  </div>
{/each}
