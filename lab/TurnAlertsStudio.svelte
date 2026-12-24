<script lang="ts">
  import { onDestroy } from 'svelte';
  import Button from '../src/lib/Button.svelte';
  import Dropdown from '../src/lib/Dropdown.svelte';
  import Switch from '../src/lib/Switch.svelte';
  import { refinedHybrid } from '../src/lib/refined';
  import type { Theme } from './model';
  import { createTurnPing } from './turn-ping';

  let { theme }: { theme: Theme } = $props();

  const ping = createTurnPing();
  onDestroy(ping.destroy);

  let slow = $state(false);
  let sound = $state(false);
  let browserAlerts = $state(false);
  let turn = $state(0);
  let showAlert = $state(false);
  let soundFailed = $state(false);
  let playbackId = 0;

  function stopSound() {
    playbackId++;
    sound = false;
    ping.stop();
  }

  async function playSound() {
    const id = ++playbackId;
    try {
      await ping.play();
    } catch {
      if (id !== playbackId) return;
      stopSound();
      soundFailed = true;
    }
  }

  function setSound(enabled: boolean) {
    if (!enabled) {
      stopSound();
      return;
    }
    soundFailed = false;
    sound = true;
    void playSound();
  }

  function setBrowserAlerts(enabled: boolean) {
    browserAlerts = enabled;
    showAlert = false;
  }

  function simulateTurn() {
    turn++;
    showAlert = browserAlerts;
    if (sound) void playSound();
  }

  function reset() {
    stopSound();
    slow = false;
    setBrowserAlerts(false);
    turn = 0;
    soundFailed = false;
  }
</script>

<main class="dropdown-studio ob-refined" data-theme={theme} data-slow={slow}
  aria-label="Turn alerts playground" use:refinedHybrid>
  <div class="dropdown-workbench">
    <div class="dropdown-heading">
      <h2>Turn alerts</h2>
      <p>Open Turn alerts and use the switches to choose your alerts. Changes take effect immediately.</p>
    </div>
    <div class="lab-actions">
      <Switch label="Slow motion" bind:checked={slow} />
      <Button variant="secondary" onclick={reset}>Reset</Button>
    </div>

    <section class="dropdown-shelf ob-surface">
      <div class="dropdown-toolbar">
        <h3>Practice draft</h3>
        <Dropdown label="Turn alerts">
          <div class="turn-options">
            <Switch label="Turn sound" bind:checked={() => sound, setSound} />
            <Switch label="Browser alerts" bind:checked={() => browserAlerts, setBrowserAlerts} />
          </div>
        </Dropdown>
      </div>

      <div class="turn-settings">
        <dl>
          <div><dt>Turn sound</dt><dd>{sound ? 'On' : 'Off'}</dd></div>
          <div><dt>Browser alerts</dt><dd>{browserAlerts ? 'On' : 'Off'}</dd></div>
        </dl>
        <Button onclick={simulateTurn}>Simulate turn</Button>
        <p role="status">
          {turn ? `Turn ${turn}.` : 'Waiting for your first turn.'}
          {#if showAlert}Simulated browser alert: It’s your pick!{/if}
          {#if soundFailed}Could not play the sample. Turn sound is off.{/if}
        </p>
        <small class="study-status">The sound is a sample. Browser alerts are simulated here and never send real notifications.</small>
      </div>
    </section>
  </div>
</main>
