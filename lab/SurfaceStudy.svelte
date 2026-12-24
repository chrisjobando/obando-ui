<script lang="ts">
  import Button from '../src/lib/Button.svelte';
  import Dialog from '../src/lib/Dialog.svelte';
  import Drawer from '../src/lib/Drawer.svelte';
  import Select from '../src/lib/Select.svelte';
  import TextField from '../src/lib/TextField.svelte';
  import { initialComics } from './model';
  import { selectionMotion } from './motion';

  let { direction }: { direction: string } = $props();
  const comics = $state(initialComics.map(comic => ({ ...comic })));
  const options = $derived(comics.map(comic => ({ value: comic.id, label: comic.title })));
  let selected = $state(initialComics[0].id);
  const comic = $derived(comics.find(item => item.id === selected) ?? comics[0]);
  let editing = $state(false);
  let detailsOpen = $state(false);
  let draft = $state('');
  let submitted = $state(false);
  const error = $derived(submitted && !draft.trim() ? 'Enter a title.' : undefined);
  let notification = $state('Reading queue ready');

  function editCard() {
    draft = comic.title;
    submitted = false;
    editing = true;
  }

  function saveCard(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault();
    submitted = true;
    if (error) {
      event.currentTarget.querySelector('input')?.focus();
      return;
    }
    comic.title = draft.trim();
    editing = false;
    notification = 'Card saved';
  }
</script>

<div class="surface-body">
  <div class="surface-container lab-texture">
    <h4>Reading queue</h4>
    <Select label="Series" {options} bind:value={selected}
      {@attach direction === 'Layered' ? selectionMotion : undefined} />
    <article class="surface-card lab-texture">
      <span class="lab-comic-cover" aria-hidden="true">{comic.initials}<small>{comic.year}</small></span>
      <div class="surface-card-copy">
        <h5>{comic.title}</h5>
        <p>{comic.publisher}</p>
        <p class="surface-counts">{comic.unread} unread · {comic.issues} issues</p>
      </div>
    </article>
    <div class="surface-actions">
      <Button onclick={editCard}>Edit card</Button>
      <Button variant="secondary" onclick={() => detailsOpen = true}>Details</Button>
    </div>
  </div>

  <div class={notification ? 'surface-notification' : undefined} role={notification ? 'status' : undefined}>
    {#if notification}
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 3 3 5-6" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      <span>{notification}</span>
    {/if}
    <button type="button" class={['lab-text-button', notification && 'surface-dismiss']}
      aria-label={notification ? 'Dismiss' : undefined}
      onclick={() => notification = notification ? '' : 'Reading queue ready'}>
      {#if notification}<span aria-hidden="true">×</span>{:else}Show notification{/if}
    </button>
  </div>
</div>

<Dialog title="Edit card" bind:open={editing}>
  <form class="lab-dialog-content" onsubmit={saveCard} novalidate>
    <p>Changes apply only to the {direction} sample.</p>
    <TextField label="Title" bind:value={draft} {error} required maxlength={60} />
    <div class="surface-actions">
      <Button type="submit">Save changes</Button>
      <button type="button" class="lab-text-button" onclick={() => editing = false}>Cancel</button>
    </div>
  </form>
</Dialog>

<Drawer title="Series details" bind:open={detailsOpen}>
  <div class="lab-dialog-content">
    <p class="lab-eyebrow">{direction} / Reading queue</p>
    <h3>{comic.title}</h3>
    <dl class="lab-review-list">
      <div><dt>Publisher</dt><dd>{comic.publisher}</dd></div>
      <div><dt>Year</dt><dd>{comic.year}</dd></div>
      <div><dt>Collected</dt><dd>{comic.issues} issues</dd></div>
      <div><dt>Unread</dt><dd>{comic.unread}</dd></div>
      <div><dt>Gaps</dt><dd>{comic.gaps}</dd></div>
    </dl>
  </div>
</Drawer>
