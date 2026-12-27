<script lang="ts">
  import { on } from 'svelte/events';
  import { prefersReducedMotion } from 'svelte/motion';
  import { MediaQuery } from 'svelte/reactivity';
  import { Button, Switch } from '../src/lib/index.js';
  import { PreviewShell } from '../src/lib/preview/index.js';

  const timing = ['--ob-press', '--ob-press-time', '--ob-select', '--ob-menu', '--ob-drawer', '--ob-tab-time', '--ob-meter-time'];
  const systemDark = new MediaQuery('(prefers-color-scheme: dark)');
  // Like the guide's Dark mode switch: follow the system until the switch is used.
  let theme = $state<'system' | 'light' | 'dark'>('system');
  const dark = $derived(theme === 'system' ? systemDark.current : theme === 'dark');
  let motion = $state(true);
  let slow = $state(false);
  let frame = $state.raw<HTMLIFrameElement>();
  let stage = $state.raw<HTMLElement>();

  function applyTheme(root: HTMLElement) {
    if (theme === 'system') delete root.dataset.theme;
    else root.dataset.theme = theme;
  }

  // Scale the stage's live tokens so slow motion follows any timing change in style.css.
  function applyMotion(root: HTMLElement) {
    for (const name of ['--ob-momentum', ...timing]) root.style.removeProperty(name);
    if (motion) delete root.dataset.obMotion;
    else root.dataset.obMotion = 'off';
    const live = root.ownerDocument.defaultView!.getComputedStyle(root);
    if (!motion || !slow || !Number(live.getPropertyValue('--ob-momentum'))) return;
    root.style.setProperty('--ob-momentum', '4');
    for (const name of timing) root.style.setProperty(name, `${parseFloat(live.getPropertyValue(name)) * 4}ms`);
  }

  $effect(() => applyTheme(document.documentElement));
  $effect(() => {
    if (!stage) return;
    applyTheme(stage);
    applyMotion(stage);
  });

  // The stage reloads on its own after some edits, so settings are reapplied on every load.
  function bridge(node: HTMLIFrameElement) {
    frame = node;
    return on(node, 'load', () => { stage = node.contentDocument?.documentElement; });
  }
</script>

<PreviewShell>
  {#snippet tools()}
    <div class="ob-cluster tools">
      <Switch label="Dark mode" bind:checked={() => dark, value => theme = value ? 'dark' : 'light'} />
      <Switch label="Motion" bind:checked={motion} />
      <Switch label="Slow motion" bind:checked={slow} disabled={!motion} />
      <Button variant="secondary" onclick={() => frame?.contentWindow?.dispatchEvent(new Event('ob-playground-replay'))}>
        Replay
      </Button>
    </div>
    {#if prefersReducedMotion.current}
      <small>Your system reduces motion, so the preview has none.</small>
    {/if}
  {/snippet}
  <iframe title="Playground" src="./stage.html" {@attach bridge}></iframe>
</PreviewShell>

<style>
  :global(body) { margin: 0; color: var(--ob-text); font: 1rem/1.5 var(--ob-body); }
  /* Same spacing RadioGroup uses between choices, so each label stays with its own switch. */
  .tools { column-gap: var(--ob-space-5); row-gap: 0; }
  small { color: var(--ob-muted); font: .875rem/1.5 var(--ob-body); }
</style>