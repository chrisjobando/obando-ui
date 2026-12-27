<script lang="ts">
  import { Accordion, Button, Dialog, InPlace, RadioGroup, Switch } from '@chrisjobando/obando-ui/svelte';

  let { choice }: { choice: string } = $props();
  const uid = $props.id();
  const times = ['On the due date', '1 day before', '3 days before'].map(label => ({ value: label, label }));
  // Switching approaches closes an open editor and keeps the saved reminder.
  let open = $derived.by(() => { void choice; return false; });
  let expanded = $state<string>();
  let saved = $state({ time: '1 day before', email: false });
  let draft = $state({ time: '', email: false });

  function edit() {
    draft = { ...saved };
    expanded = undefined;
  }
</script>

{#snippet fields(close: () => void)}
  <div class="ob-stack">
    <RadioGroup name="{uid}-time" label="Remind me" options={times} bind:value={draft.time} />
    {#snippet advanced()}
      <Switch label="Also send email" bind:checked={draft.email} />
    {/snippet}
    <Accordion items={[{ id: 'advanced', label: 'Advanced settings', content: advanced }]} bind:open={expanded} />
    <div class="ob-dialog-actions">
      <Button variant="secondary" onclick={close}>Cancel</Button>
      <Button onclick={() => { saved = { ...draft }; close(); }}>Save</Button>
    </div>
  </div>
{/snippet}

<div class="ob-stack">
  <div class="ob-cluster">
    <strong>Jane Eyre</strong>
    <span role="status">Reminder: {saved.time}{saved.email ? ' · Email' : ''}</span>
  </div>

  {#if choice === 'dialog'}
    <Button onclick={() => { edit(); open = true; }}>Edit reminder</Button>
    <Dialog title="Edit reminder" placement="adaptive" closeIcon bind:open={() => open, value => open = value}>
      {@render fields(() => open = false)}
    </Dialog>
  {:else}
    <InPlace bind:open={() => open, value => open = value}>
      {#snippet list(show)}
        <Button onclick={event => { edit(); show(event.currentTarget); }}>Edit reminder</Button>
      {/snippet}
      {#snippet editor(close)}
        <h3 tabindex="-1">Edit reminder</h3>
        {@render fields(close)}
      {/snippet}
    </InPlace>
  {/if}
</div>
