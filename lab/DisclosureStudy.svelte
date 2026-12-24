<script lang="ts">
  import Accordion from '../src/lib/Accordion.svelte';
  import Button from '../src/lib/Button.svelte';
  import Dialog from '../src/lib/Dialog.svelte';
  import InPlace from '../src/lib/InPlace.svelte';
  import Select from '../src/lib/Select.svelte';
  import Switch from '../src/lib/Switch.svelte';
  import { initialComics as comics } from './model';

  const times = ['Morning', 'Afternoon', 'Evening'].map(label => ({ label, value: label }));
  const frequencies = ['Daily', 'Weekends', 'Weekly'].map(label => ({ label, value: label }));
  const defaults = { time: 'Evening', frequency: 'Weekends', unreadOnly: true };
  const reminders = $state(comics.map(() => ({ ...defaults })));
  let sheet = $state(false);
  let open = $state(false);
  let selected = $state(0);
  let draft = $state({ ...defaults });
  let advanced = $state<string | undefined>();
  let message = $state('');
  let sheetOrigin: HTMLElement;
  let savedScroll: ScrollToOptions;

  function edit(index: number) {
    selected = index;
    draft = { ...reminders[index] };
    advanced = undefined;
    message = '';
  }

  function showSheet(trigger: HTMLElement) {
    sheetOrigin = trigger;
    savedScroll = { left: window.scrollX, top: window.scrollY, behavior: 'instant' };
    open = true;
  }

  function returnToRow() {
    sheetOrigin.focus({ preventScroll: true });
    window.scrollTo(savedScroll);
  }

  function save() {
    reminders[selected] = { ...draft };
    message = `Reminder saved for ${comics[selected].title}.`;
  }
</script>

{#snippet fields(close: () => void)}
  <div class="editor">
    <Select label="Reading time" bind:value={draft.time} options={times} />
    {#snippet advancedSettings()}
      <div class="editor">
        <Select label="Repeat" bind:value={draft.frequency} options={frequencies} />
        <Switch label="Only with unread issues" bind:checked={draft.unreadOnly} />
      </div>
    {/snippet}
    <Accordion bind:open={advanced}
      items={[{ id: 'advanced', label: 'Advanced settings', content: advancedSettings }]} />
    <div class="ob-dialog-actions">
      <Button variant="secondary" onclick={close}>Cancel</Button>
      <Button onclick={() => { save(); close(); }}>Save reminder</Button>
    </div>
  </div>
{/snippet}

<div class="experiment-options" role="group" aria-label="Reminder editor">
  {#each [false, true] as mode (mode)}
    <Button variant="secondary" aria-pressed={sheet === mode} disabled={open} onclick={() => sheet = mode}>
      {mode ? 'Adaptive sheet' : 'In place'}
    </Button>
  {/each}
  {#if sheet}
    <span class="experiment-note">Bottom on phones, centered on desktop.</span>
  {/if}
</div>

{#snippet rows(show: (trigger: HTMLElement) => void)}
  <div class="list">
    <h3>Reading reminders</h3>
    {#each comics as comic, i (comic.id)}
      {@const reminder = reminders[i]}
      <div class="experiment-row">
        <div>
          <strong>{comic.title}</strong>
          <p class="experiment-note">{reminder.time} · {reminder.frequency}{reminder.unreadOnly ? ' · Unread only' : ''}</p>
        </div>
        <Button variant="secondary" aria-label="Edit reminder for {comic.title}"
          onclick={event => { edit(i); show(event.currentTarget); }}>Edit reminder</Button>
      </div>
    {/each}
  </div>
{/snippet}

<section class="experiment-panel frame">
  {#if sheet}
    {@render rows(showSheet)}
  {:else}
    <InPlace bind:open list={rows}>
      {#snippet editor(close)}
        <div class="detail">
          <h3 tabindex="-1">{comics[selected].title}</h3>
          {@render fields(close)}
        </div>
      {/snippet}
    </InPlace>
  {/if}
</section>
<p class="experiment-note" role="status">{message}</p>

{#if sheet}
  <Dialog title={comics[selected].title} placement="adaptive" closeIcon bind:open onclose={returnToRow}>
    {@render fields(() => open = false)}
  </Dialog>
{/if}

<style>
  .experiment-options .experiment-note { margin-inline-start: 8px; font-size: 13px; }
  .frame { overflow: clip; padding: clamp(16px, 3vw, 24px); }
  .list, .detail, .editor {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
  }
  .detail { grid-template-rows: auto 1fr; }
  .detail > .editor { grid-template-rows: auto 1fr auto; }
  .list h3, .detail h3 { font-size: 1.25rem; }
  .detail h3 { scroll-margin-block: 16px min(14rem, 50dvh); }
  .detail h3:focus-visible { outline: 2px solid var(--ob-focus); outline-offset: 4px; }

  .experiment-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    border-top: 1px solid var(--lab-stroke);
    padding-top: 12px;
  }
  [role="status"] { min-height: 1lh; }

  @media (max-width: 40rem) {
    .list { gap: 10px; }
    .experiment-row { gap: 8px; padding-top: 8px; }
    .experiment-row .experiment-note { font-size: 13px; line-height: 1.35; }
    .experiment-row :global(.ob-button) { padding-inline: 6px; }
  }
</style>
