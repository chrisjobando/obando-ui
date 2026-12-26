<script lang="ts">
  import Pagination from '../src/lib/Pagination.svelte';
  import SideNav from '../src/lib/SideNav.svelte';
  import Stepper from '../src/lib/Stepper.svelte';
  import type { NavigationItem } from '../src/lib/navigation';
  import { initialComics } from './model';

  let { kind, weighted }: { kind: 'side-nav' | 'stepper' | 'pagination'; weighted: boolean } = $props();
  const uid = $props.id();
  const [orbit, , , orchard] = initialComics;
  const views = [
    { label: 'Library', href: `#${uid}-library`, books: initialComics },
    { label: 'Unread', href: `#${uid}-unread`, books: initialComics.filter(book => book.unread > 0) },
    { label: 'Finished', href: `#${uid}-finished`, books: initialComics.filter(book => !book.unread) }
  ];
  const steps = [
    { label: 'Recap', detail: 'The crew spotted a second moon in issue 8.' },
    { label: 'Read', detail: 'Pick up issue 9 on page 12.' },
    { label: 'Discuss', detail: 'Why is only one moon on the map?' }
  ];
  const pages = [
    'At dusk, a gate opens between the trees.',
    'A narrow path winds past the last pear tree.',
    'A fox waits beside a broken lantern.',
    'It nudges a silver key into the moonlight.',
    'The key fits a lock in the trunk.'
  ];

  let index = $state(0);
  const view = $derived(views[index]);

  function onNavigate(item: NavigationItem, event: MouseEvent) {
    event.preventDefault();
    index = views.findIndex(view => view.href === item.href);
  }
</script>

{#snippet comic(book: typeof orbit, detail: string)}
  <span class="lab-comic-cover" aria-hidden="true">{book.initials}</span>
  <div><strong>{book.title}</strong><small>{detail}</small></div>
{/snippet}

<div class="tracks ob-stack" data-ob-weight={weighted ? undefined : 'off'}>
  {#if kind === 'side-nav'}
    <div class="desk">
      <SideNav label="Comic Desk" items={views} current={view.href} {onNavigate} collapsible={false} />
      <p role="status"><strong>{view.label}</strong> · {view.books.length} series</p>
      <ul id={view.href.slice(1)}>
        {#each view.books as book (book.id)}
          <li class="lab-comic-row">
            {@render comic(book, `${book.issues - book.unread} of ${book.issues} issues read`)}
          </li>
        {/each}
      </ul>
    </div>
  {:else if kind === 'stepper'}
    <Stepper label="{orbit.title} book club" steps={steps.map(step => step.label)} bind:index />
    <div class="step-status" role="status">
      {#each steps as step, i (step.label)}
        <div class="lab-comic-row" aria-hidden={i !== index}>
          {@render comic(orbit, `Step ${i + 1} of ${steps.length} · ${step.detail}`)}
        </div>
      {/each}
    </div>
  {:else}
    <Pagination label="{orchard.title} preview" count={pages.length}
      bind:page={() => index + 1, (page: number) => index = page - 1} />
    <div class="lab-comic-row" role="status">
      {@render comic(orchard, `Page ${index + 1} of ${pages.length} · ${pages[index]}`)}
    </div>
  {/if}
</div>

<style>
  .tracks { grid-template-columns: minmax(0, 1fr); overflow-wrap: anywhere; }
  .step-status { display: grid; grid-template-columns: minmax(0, 1fr); }
  .step-status > .lab-comic-row { grid-area: 1 / 1; }
  .step-status > [aria-hidden="true"] { visibility: hidden; }
  .desk {
    display: grid;
    grid-template-columns: min(42%, 10rem) minmax(0, 1fr);
    grid-template-rows: auto 1fr;
    column-gap: var(--ob-gap);
  }
  .desk :global(.ob-side) { grid-row: 1 / -1; width: auto; }
  .desk p { align-self: center; min-height: 44px; align-content: center; font-size: .875rem; }
  ul { container-type: inline-size; list-style: none; margin: 0; padding: 0; }
  li { padding-block: var(--ob-space-2); }
  li + li { border-block-start: 1px solid var(--ob-surface-line); }
  small { color: var(--ob-muted); font-size: .875rem; }
  @container (width < 12rem) {
    li .lab-comic-cover { display: none; }
  }

</style>
