<script lang="ts">
  import { tick } from 'svelte';
  import Accordion from '../src/lib/Accordion.svelte';
  import Button from '../src/lib/Button.svelte';
  import TextField from '../src/lib/TextField.svelte';

  let open = $state<string>();
  let trainer = $state('');
  let submitted = $state(false);
  let saved = $state(false);
  const name = $derived(trainer.trim());
  const error = $derived(submitted && !name ? 'Enter a trainer name.' : undefined);
  const detail = $derived(name || (error ? 'Name missing' : 'Trainer name required'));

  async function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault();
    const form = event.currentTarget;
    submitted = true;
    saved = !error;
    if (error) {
      open = 'host';
      // Wait for Accordion to remove inert and TextField to link its error.
      await tick();
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }
  }
</script>

{#snippet summary()}
  <strong>Room host</strong>
  <span class="ob-caption" data-invalid={!!error}>{detail}</span>
{/snippet}

{#snippet content()}
  <TextField label="Trainer name" name="trainer" required maxlength={40} autocomplete="nickname"
    bind:value={trainer} {error} oninput={() => saved = false} />
{/snippet}

<form class="ob-stack" aria-label="Draft room setup" novalidate onsubmit={submit}>
  <Accordion bind:open items={[{ id: 'host', label: `Room host: ${detail}`, summary, content }]} />
  <div class="ob-cluster">
    <Button type="submit">Save setup</Button>
    <small role="status">{saved ? 'Draft room setup saved.' : ''}</small>
  </div>
</form>

<style>
  form { grid-template-columns: minmax(0, 1fr); }
  .ob-caption { overflow-wrap: anywhere; }
  .ob-caption[data-invalid=true] { color: var(--ob-danger); }
  [role=status] { color: var(--ob-success); }
</style>
