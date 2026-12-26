<script lang="ts">
  import { tick } from 'svelte';
  import { flip } from 'svelte/animate';
  import { prefersReducedMotion } from 'svelte/motion';
  import Button from '../src/lib/Button.svelte';
  import Checkbox from '../src/lib/Checkbox.svelte';
  import Meter from '../src/lib/Meter.svelte';
  import RadioGroup from '../src/lib/RadioGroup.svelte';
  import Slider from '../src/lib/Slider.svelte';
  import Switch from '../src/lib/Switch.svelte';
  import TabGroup from '../src/lib/TabGroup.svelte';
  import TextField from '../src/lib/TextField.svelte';
  import type { Theme } from './model';
  import { caretReveal, lineMotion, motionAttraction, reorderMotion, selectionTravel } from './motion';

  const uid = $props.id();
  let { theme }: { theme: Theme } = $props();
  const samples = [
    { treatment: 'solid', label: 'Solid' },
    { treatment: 'momentum', label: 'Momentum' }
  ];
  const examples = [
    { value: 'accordion', label: 'Accordion', hint: 'Open a question about borrowing books.',
      description: 'The answer expands and contracts as the chevron turns.' },
    { value: 'button', label: 'Button', hint: 'Save the book or remove it from your shelf.',
      description: 'The button springs back after a press.' },
    { value: 'carousel', label: 'Carousel', hint: 'Pick a dot to browse featured books.',
      description: 'The active dot stretches slightly as it moves.' },
    { value: 'checkbox', label: 'Checkbox', hint: 'Mark the chapter as read.',
      description: 'The checkmark settles into the box.' },
    { value: 'drag', label: 'Drag and drop', hint: 'Drag a grip or use the arrows to reorder your reading list.',
      description: 'Books slide aside to make room.' },
    { value: 'panel', label: 'Drawer', hint: 'Open the drawer to see your reading settings.',
      description: 'The drawer slides in from the edge and retracts to the handle.' },
    { value: 'dropdown', label: 'Dropdown', hint: 'Choose how to sort your bookshelf.',
      description: 'The choices unfold below the button and fold back up.' },
    { value: 'indicator', label: 'Indicator', hint: 'Try Books to Notes for a longer jump.',
      description: 'The underline tapers as it moves.' },
    { value: 'drawer', label: 'NavDrawer', hint: 'Open a drawer and pick a section.',
      description: 'The drawer slides in and out with the selected row highlighted.' },
    { value: 'pagination', label: 'Pagination', hint: 'Jump from page 1 to page 5.',
      description: 'The highlight stretches slightly between pages.' },
    { value: 'radio', label: 'RadioGroup', hint: 'Choose a format for your book.',
      description: 'The dot slips under the surface and emerges in the next circle.' },
    { value: 'cards', label: 'Selectable cards', hint: 'Choose your next book.',
      description: 'The card edge lifts slightly, and the selected card presses in.' },
    { value: 'side', label: 'SideNav', hint: 'Pick a row or collapse the sidebar.',
      description: 'The highlight stretches vertically between rows.' },
    { value: 'range', label: 'Slider & Meter', hint: 'Drag either slider to fill both meters.',
      description: 'The thumb stretches as the meter fills or drains.' },
    { value: 'stepper', label: 'Stepper', hint: 'Skip from Choose to Borrow.',
      description: 'The marker stretches slightly between steps.' },
    { value: 'switch', label: 'Switch', hint: 'Turn reading reminders on or off.',
      description: 'The thumb stretches, then rounds out.' },
    { value: 'tabs', label: 'TabGroup', hint: 'Switch between your shelf, lists and notes.',
      description: 'The highlight stretches toward the next tab.' },
    { value: 'field', label: 'Text field', hint: 'Type a book title in either field.',
      description: 'A preview caret appears at the end of the title.' },
    { value: 'tooltip', label: 'Tooltip', hint: 'Hover, focus or tap to check the renewal limit.',
      description: 'The tip appears beside the renewal button.' }
  ];
  const views = ['Books', 'Lists', 'Notes'];
  const icons = [
    'M3 4h6a3 3 0 0 1 3 3v14a3 3 0 0 0-3-3H3z M21 4h-6a3 3 0 0 0-3 3v14a3 3 0 0 1 3-3h6z',
    'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',
    'M4 3h16v12l-6 6H4z M14 21v-6h6M8 8h8M8 12h5'
  ];
  const formats = [
    { value: 'print', label: 'Print' },
    { value: 'ebook', label: 'Ebook' },
    { value: 'audio', label: 'Audio' }
  ];
  const pages = [1, 2, 3, 4, 5];
  const steps = ['Choose', 'Review', 'Borrow'];
  const slides = ['The Secret Garden', 'Treasure Island', 'Little Women', 'Jane Eyre', 'The Time Machine'];
  const questions = [
    { title: 'How long can I keep a book?', answer: 'Each loan lasts 21 days.' },
    { title: 'Can I renew a loan?', answer: 'Yes, unless another reader has placed a hold.' }
  ];
  const sorts = ['Title', 'Author', 'Date added'];
  const cards = [
    { title: 'Jane Eyre', author: 'Charlotte Brontë' },
    { title: 'Little Women', author: 'Louisa May Alcott' }
  ];

  let example = $state('accordion');
  const currentExample = $derived(examples.find(option => option.value === example) ?? examples[0]);
  let question = $state(-1);
  let saved = $state(false);
  let chapterRead = $state(false);
  let bookOrder = $state(slides.slice(0, 3));
  let bookStatus = $state('');
  let reordering = $state(false);
  let panelOpen = $state(false);
  let dropdownOpen = $state(false);
  let sort = $state(sorts[0]);
  let card = $state(0);
  let titleQuery = $state('');
  let tooltipOpen = $state(false);
  let index = $state(0);
  let checked = $state(false);
  let tab = $state(views[0]);
  let side = $state(0);
  let collapsed = $state(false);
  let drawerOpen = $state(false);
  let drawerView = $state(views[0]);
  let format = $state(formats[0].value);
  let progress = $state(25);
  let page = $state(0);
  let step = $state(0);
  let slide = $state(0);
  let slowRequested = $state(false);
  const slow = $derived(slowRequested && !prefersReducedMotion.current);

  function selectExample(value: string) {
    dropdownOpen = false;
    tooltipOpen = false;
    example = value;
  }

  function playBoth() {
    switch (example) {
      case 'accordion': question = question < 0 ? 0 : -1; break;
      case 'button': saved = !saved; break;
      case 'checkbox': chapterRead = !chapterRead; break;
      case 'drag': moveBook(0, bookOrder.length - 1); break;
      case 'panel': panelOpen = !panelOpen; break;
      case 'dropdown': dropdownOpen = !dropdownOpen; break;
      case 'cards': card = (card + 1) % cards.length; break;
      case 'field': titleQuery = titleQuery ? '' : 'Jane Eyre'; break;
      case 'tooltip': tooltipOpen = !tooltipOpen; break;
      case 'indicator': index = (index + 1) % views.length; break;
      case 'switch': checked = !checked; break;
      case 'tabs': tab = views[(views.indexOf(tab) + 1) % views.length]; break;
      case 'side': side = (side + 1) % views.length; break;
      case 'drawer': drawerOpen = !drawerOpen; break;
      case 'radio': {
        const current = formats.findIndex(option => option.value === format);
        format = formats[(current + 1) % formats.length].value;
        break;
      }
      case 'range': progress = progress === 100 ? 0 : Math.min(progress + 25, 100); break;
      case 'pagination': page = (page + 1) % pages.length; break;
      case 'stepper': step = (step + 1) % steps.length; break;
      case 'carousel': slide = (slide + 1) % slides.length; break;
    }
  }

  function moveBook(from: number, to: number) {
    if (from === to || from < 0 || from >= bookOrder.length || to < 0 || to >= bookOrder.length) return;

    const focused = document.activeElement;
    const next = [...bookOrder];
    const [book] = next.splice(from, 1);
    next.splice(to, 0, book);
    bookOrder = next;
    bookStatus = `${book} moved to position ${to + 1} of ${bookOrder.length}.`;

    if (focused instanceof HTMLButtonElement && focused.matches('.motion-order button')) {
      void tick().then(() => focused.focus({ preventScroll: true }));
    }
  }

  function dismissOutside(event: MouseEvent) {
    const target = event.target;
    if (!(target instanceof Element) || target.closest('[data-motion-play]')) return;
    if (!target.closest('.motion-dropdown')) dropdownOpen = false;
    if (!target.closest('.motion-tooltip')) tooltipOpen = false;
  }

  function closeOnEscape(event: KeyboardEvent, triggerId?: string) {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    if (example === 'drawer' && drawerOpen) drawerOpen = false;
    else if (example === 'panel' && panelOpen) panelOpen = false;
    else if (example === 'dropdown' && dropdownOpen) dropdownOpen = false;
    else if (example === 'tooltip' && tooltipOpen) tooltipOpen = false;
    else return;
    event.preventDefault();
    event.stopPropagation();
    if (triggerId) document.getElementById(triggerId)?.focus();
  }
</script>

<svelte:window onclick={dismissOutside} onkeydown={event => closeOnEscape(event)} />

{#snippet books()}<p>12 books on your shelf</p>{/snippet}
{#snippet lists()}<p>3 reading lists</p>{/snippet}
{#snippet notes()}<p>8 saved notes</p>{/snippet}

{#snippet viewIcon(i: number)}
  <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d={icons[i]} />
  </svg>
{/snippet}

<main class="studio motion-studio" aria-label="Motion review" data-slow={slow} data-example={example} use:motionAttraction>
  <header class="studio-toolbar">
    <div>
      <h2>Momentum &amp; motion</h2>
      <p>{currentExample.hint}</p>
      {#if prefersReducedMotion.current}<p>Reduced motion is on. Both examples update immediately.</p>{/if}
    </div>
    <div class="studio-tools">
      <Switch label="Slow motion" disabled={prefersReducedMotion.current}
        bind:checked={() => slow, (value: boolean) => { slowRequested = value; }} />
      <Button data-motion-play onclick={playBoth} onkeydown={event => closeOnEscape(event)}>Play both</Button>
    </div>
  </header>

  <nav class="motion-index" aria-label="Motion examples">
    {#each examples as { value, label } (value)}
      <button type="button" aria-current={example === value ? 'true' : undefined}
        onclick={() => selectExample(value)}>{label}</button>
    {/each}
  </nav>

  <div class="motion-pair" data-ob-range-group>
    {#each samples as { treatment, label } (treatment)}
      {const momentum = $derived(treatment === 'momentum')}
      <section class="motion-sample ob-surface ob-refined" data-ob-motion={momentum ? 'on' : 'off'}
        data-theme={theme} data-treatment={treatment} aria-label={label}>
        <header>
          <h3>{label}</h3>
          <p>{momentum ? currentExample.description : 'Moves directly into place.'}</p>
        </header>
        {#if example === 'accordion'}
          <div class="motion-example">
            <h4>Accordion</h4>
            <div class="motion-accordion">
              {#each questions as { title, answer }, i (title)}
                <button type="button" aria-expanded={question === i} aria-controls="{uid}-{treatment}-answer-{i}"
                  onclick={() => question = question === i ? -1 : i}>
                  {title}<span class="motion-chevron" aria-hidden="true"></span>
                </button>
                <div class="motion-fold" data-open={question === i} aria-hidden={question !== i} inert={question !== i}>
                  <div class="motion-clip">
                    <p id="{uid}-{treatment}-answer-{i}">{answer}</p>
                  </div>
                </div>
              {/each}
            </div>
          </div>
        {:else if example === 'button'}
          <div class="motion-example">
            <h4>Button</h4>
            <div class="motion-button">
              <Button variant="primary" aria-pressed={saved} onclick={() => saved = !saved}>
                {#if saved}<span aria-hidden="true">✓ </span>{/if}Save book
              </Button>
            </div>
          </div>
        {:else if example === 'checkbox'}
          <div class="motion-example">
            <h4>Checkbox</h4>
            <div class="motion-check">
              <Checkbox label="Mark chapter as read" bind:checked={chapterRead} />
            </div>
          </div>
        {:else if example === 'panel'}
          <div class="motion-example">
            <h4>Drawer</h4>
            <div class="motion-panel-demo">
              <button type="button" class="motion-handle" aria-expanded={panelOpen}
                aria-controls="{uid}-{treatment}-panel" onkeydown={event => closeOnEscape(event)}
                onclick={event => { event.currentTarget.focus(); panelOpen = !panelOpen; }}>
                <span>Reading settings</span>
              </button>
              <div class="motion-fold" data-open={panelOpen} aria-hidden={!panelOpen} inert={!panelOpen}>
                <div class="motion-clip">
                  <div class="motion-panel" id="{uid}-{treatment}-panel">
                    <strong>Page layout</strong>
                    <p>Serif type · 18 pt · Wide margins</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        {:else if example === 'dropdown'}
          {const triggerId = $derived(`${uid}-${treatment}-sort`)}
          <div class="motion-example">
            <h4>Dropdown</h4>
            <div class="motion-dropdown">
              <button type="button" id={triggerId} aria-expanded={dropdownOpen}
                aria-controls="{uid}-{treatment}-sorts" onkeydown={event => closeOnEscape(event)}
                onclick={event => { event.currentTarget.focus(); dropdownOpen = !dropdownOpen; }}>
                Sort by: {sort}<span class="motion-chevron" aria-hidden="true"></span>
              </button>
              <div class="motion-fold" data-open={dropdownOpen} aria-hidden={!dropdownOpen} inert={!dropdownOpen}>
                <div class="motion-clip">
                  <ul id="{uid}-{treatment}-sorts">
                    {#each sorts as choice (choice)}
                      <li>
                        <button type="button" aria-pressed={sort === choice}
                          onkeydown={event => closeOnEscape(event, triggerId)}
                          onclick={() => {
                            sort = choice;
                            dropdownOpen = false;
                            document.getElementById(triggerId)?.focus();
                          }}>{choice}</button>
                      </li>
                    {/each}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        {:else if example === 'cards'}
          <div class="motion-example">
            <h4>Selectable cards</h4>
            <div class="motion-cards" role="group" aria-label="Next book">
              {#each cards as { title, author }, i (title)}
                <button type="button" class="motion-card" aria-pressed={card === i} onclick={() => card = i}>
                  <span><strong>{title}</strong> {author}</span>
                </button>
              {/each}
            </div>
          </div>
        {:else if example === 'field'}
          <div class="motion-example">
            <h4>Text field</h4>
            <div class="motion-field" use:caretReveal={momentum}>
              <TextField label="Book title" placeholder="Search your shelf" bind:value={titleQuery} />
            </div>
          </div>
        {:else if example === 'tooltip'}
          <div class="motion-example">
            <h4>Tooltip</h4>
            <div class="motion-tooltip" role="group" aria-label="Loan renewals" onpointerleave={event => {
              if (event.pointerType !== 'touch') tooltipOpen = false;
            }}>
              <button type="button" aria-describedby="{uid}-{treatment}-tip"
                onpointerenter={event => { if (event.pointerType !== 'touch') tooltipOpen = true; }}
                onfocus={() => tooltipOpen = true} onblur={() => tooltipOpen = false}
                onkeydown={event => closeOnEscape(event)}
                onclick={event => { event.currentTarget.focus(); tooltipOpen = true; }}>
                Renewal limit
              </button>
              <span id="{uid}-{treatment}-tip" role="tooltip" hidden={!tooltipOpen}>Renew each book up to twice.</span>
            </div>
          </div>
        {:else if example === 'indicator'}
          <div class="motion-example">
            <h4>Indicator</h4>
            <div class="motion-links" role="group" aria-label="Reading view" style:--demo-current={index}
              use:lineMotion={{ index, enabled: momentum, slow }}>
              {#each views as view, i (view)}
                <button type="button" aria-pressed={index === i} onclick={() => index = i}><span>{view}</span></button>
              {/each}
            </div>
          </div>
        {:else if example === 'switch'}
          <div class="motion-example">
            <h4>Switch</h4>
            <div class="motion-switch">
              <Switch label="Reminders" bind:checked />
            </div>
          </div>
        {:else if example === 'tabs'}
          <div class="motion-example">
            <h4>TabGroup</h4>
            <div class="motion-tabs">
              <TabGroup label="Reading view" bind:value={tab} tabs={[
                { value: 'Books', label: 'Books', content: books },
                { value: 'Lists', label: 'Lists', content: lists },
                { value: 'Notes', label: 'Notes', content: notes }
              ]} />
            </div>
          </div>
        {:else if example === 'side'}
          <div class="motion-example">
            <div class="ob-cluster" style="grid-column: 1 / -1; justify-content: space-between; overflow-wrap: anywhere">
              <h4>SideNav</h4>
              <Button variant="secondary" aria-expanded={!collapsed} aria-controls="{uid}-{treatment}-side"
                onclick={() => collapsed = !collapsed}>{collapsed ? 'Expand' : 'Collapse'}</Button>
            </div>
            <div class="motion-track motion-side" id="{uid}-{treatment}-side" role="group" aria-label="Reading Room"
              data-collapsed={collapsed} style:--motion-index={side}
              use:selectionTravel={{ index: side, enabled: momentum, slow }}>
              {#each views as view, i (view)}
                <button type="button" aria-label={view} title={collapsed ? view : undefined}
                  aria-pressed={side === i} onclick={() => side = i}>
                  {@render viewIcon(i)}
                  <span hidden={collapsed}>{view}</span>
                </button>
              {/each}
            </div>
          </div>
        {:else if example === 'drawer'}
          {const triggerId = $derived(`${uid}-${treatment}-toggle`)}
          <div class="motion-example">
            <h4>NavDrawer</h4>
            <Button variant="secondary" id={triggerId} aria-controls="{uid}-{treatment}-drawer"
              aria-expanded={drawerOpen} onkeydown={event => closeOnEscape(event)}
              onclick={event => { event.currentTarget.focus(); drawerOpen = !drawerOpen; }}>
              {drawerOpen ? 'Close drawer' : 'Open drawer'}
            </Button>
            <div class="motion-fold" data-open={drawerOpen} aria-hidden={!drawerOpen} inert={!drawerOpen}>
              <div class="motion-clip">
                <div class="motion-drawer" id="{uid}-{treatment}-drawer" role="group" aria-label="Reading Room"
                  class:motion-track={momentum}
                  data-open={drawerOpen}
                  style:--motion-index={views.indexOf(drawerView)}
                  use:selectionTravel={{ index: views.indexOf(drawerView), enabled: momentum && drawerOpen, slow }}>
                  {#each views as view, i (view)}
                    <button type="button" aria-pressed={drawerView === view} onclick={() => drawerView = view}
                      onkeydown={event => closeOnEscape(event, triggerId)}>
                      {@render viewIcon(i)}
                      <span>{view}</span>
                    </button>
                  {/each}
                </div>
              </div>
            </div>
          </div>
        {:else if example === 'radio'}
          <div class="motion-example">
            <h4>RadioGroup</h4>
            <RadioGroup label="Format" name="{uid}-{treatment}-format" options={formats} bind:value={format} />
          </div>
        {:else if example === 'range'}
          <div class="motion-example">
            <h4>Slider &amp; Meter</h4>
            <div class="motion-range">
              <Slider label="Reading progress" min={0} max={100} unit="%" bind:value={progress} />
              <Meter label="Book completed" min={0} max={100} unit="%" value={progress} />
            </div>
          </div>
        {:else if example === 'pagination'}
          <div class="motion-example">
            <h4>Pagination</h4>
            <div class="motion-track motion-pagination" role="group" aria-label="Pages" style:--motion-index={page}
              use:selectionTravel={{ index: page, enabled: momentum, slow }}>
              {#each pages as number, i (number)}
                <button type="button" aria-label="Page {number}" aria-pressed={page === i}
                  onclick={() => page = i}><span>{number}</span></button>
              {/each}
            </div>
          </div>
        {:else if example === 'stepper'}
          <div class="motion-example">
            <h4>Stepper</h4>
            <div class="motion-track motion-stepper" role="group" aria-label="Borrow a book" style:--motion-index={step}
              style:--motion-count={steps.length} use:selectionTravel={{ index: step, enabled: momentum, slow }}>
              {#each steps as name, i (name)}
                <button type="button" aria-pressed={step === i} onclick={() => step = i}>
                  <span class="step-dot" aria-hidden="true"></span>{name}
                </button>
              {/each}
            </div>
          </div>
        {:else if example === 'drag'}
          <div class="motion-example">
            <h4>Drag and drop</h4>
            <ol class="motion-order" aria-label="Reading order"
              use:reorderMotion={{ enabled: momentum, slow, move: moveBook, dragging: (active: boolean) => { reordering = active; } }}>
              {#each bookOrder as book, i (book)}
                <li animate:flip={{ duration: momentum && !reordering && !prefersReducedMotion.current ? (slow ? 720 : 180) : 0 }}>
                  <button type="button" class="motion-grip" aria-label="Move {book}"
                    onkeydown={event => {
                      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
                      event.preventDefault();
                      moveBook(i, i + (event.key === 'ArrowUp' ? -1 : 1));
                    }}>
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="currentColor">
                      <circle cx="6" cy="4" r="1.5" /><circle cx="12" cy="4" r="1.5" />
                      <circle cx="6" cy="9" r="1.5" /><circle cx="12" cy="9" r="1.5" />
                      <circle cx="6" cy="14" r="1.5" /><circle cx="12" cy="14" r="1.5" />
                    </svg>
                  </button>
                  <span>{book}</span>
                  <button type="button" aria-label="Move {book} up" aria-disabled={i === 0}
                    onclick={() => moveBook(i, i - 1)}>↑</button>
                  <button type="button" aria-label="Move {book} down" aria-disabled={i === bookOrder.length - 1}
                    onclick={() => moveBook(i, i + 1)}>↓</button>
                </li>
              {/each}
            </ol>
            {#if !momentum}<span class="motion-status" role="status">{bookStatus}</span>{/if}
          </div>
        {:else if example === 'carousel'}
          <div class="motion-example">
            <h4>Carousel</h4>
            <p class="motion-caption">{slides[slide]}</p>
            <div class="motion-track motion-carousel" role="group" aria-label="Featured books" style:--motion-index={slide}
              use:selectionTravel={{ index: slide, enabled: momentum, slow }}>
              {#each slides as title, i (title)}
                <button type="button" aria-label="Slide {i + 1}: {title}" aria-pressed={slide === i}
                  onclick={() => slide = i}></button>
              {/each}
            </div>
          </div>
        {/if}
      </section>
    {/each}
  </div>
</main>
