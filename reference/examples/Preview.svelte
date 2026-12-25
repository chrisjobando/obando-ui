<script lang="ts">
  import { Checkbox, Preview, TextField, type PreviewMode } from '@chrisjobando/obando-ui/svelte';

  let mode = $state<PreviewMode>('desktop');
  const sizes = {
    mobile: { width: 390, height: 844 },
    tablet: { width: 768, height: 1024 },
    desktop: { width: 1280, height: 800 }
  };
  let availableWidth = $state(1280);
  let note = $state('');
  let favorites = $state(false);
  const scale = $derived(Math.min(1, availableWidth / sizes[mode].width));
  const books = [
    { title: 'The Secret Garden', author: 'Frances Hodgson Burnett', detail: 'On your shelf', favorite: true },
    { title: 'Treasure Island', author: 'Robert Louis Stevenson', detail: 'Ready to borrow', favorite: false },
    { title: 'Little Women', author: 'Louisa May Alcott', detail: 'Saved for later', favorite: true }
  ];
  const visibleBooks = $derived(books.filter(book => !favorites || book.favorite));

  function measure(host: HTMLDivElement) {
    const observer = new ResizeObserver(() => availableWidth = host.clientWidth);
    observer.observe(host);
    availableWidth = host.clientWidth;
    return () => observer.disconnect();
  }
</script>

<div class="preview-study ob-stack" {@attach measure}>
  <Preview bind:mode {...sizes[mode]} {scale} />
  <p class="hint">Change the viewport to rearrange this sample reading shelf. Your note and filters stay in place.</p>
  <div class="preview-fit" style:width={`${sizes[mode].width * scale}px`} style:height={`${sizes[mode].height * scale}px`}>
    <section class="preview-app" aria-label="Sample reading shelf"
      style:width={`${sizes[mode].width}px`} style:height={`${sizes[mode].height}px`}
      style:transform="scale({scale})">
      <div class="shelf-content ob-stack">
        <header class="ob-cluster">
          <div><strong>Reading Room</strong><p>A little time for a good book.</p></div>
          <span>3 books on your shelf</span>
        </header>
        <div class="shelf-tools">
          <TextField label="Reading note" placeholder="What will you read next?" bind:value={note} />
          <Checkbox label="Favorites only" bind:checked={favorites} />
        </div>
        <div class="shelf-books">
          {#each visibleBooks as book (book.title)}
            <article class="ob-stack">
              <small>{book.detail}</small>
              <h3>{book.title}</h3>
              <p>{book.author}</p>
              <span>{book.favorite ? 'Favorite' : 'Available today'}</span>
            </article>
          {/each}
        </div>
      </div>
    </section>
  </div>
</div>

<style>
  .preview-study { width: 100%; min-width: 0; }
  .hint { font-size: .875rem; color: var(--ob-muted); }
  .preview-fit { position: relative; margin-inline: auto; max-width: 100%; overflow: hidden; }
  .preview-app { position: absolute; inset: 0 auto auto 0; transform-origin: top left; overflow: auto; container: shelf / inline-size; background: var(--ob-bg); border: 1px solid var(--ob-surface-line, var(--ob-line)); border-radius: 12px; }
  .shelf-content { padding: var(--ob-section); gap: var(--ob-section); }
  header { justify-content: space-between; border-bottom: 1px solid var(--ob-surface-line, var(--ob-line)); padding-bottom: var(--ob-space-4); }
  header strong { font: 650 1.5rem var(--ob-heading); }
  header p, header > span, article p, article span, small { color: var(--ob-muted); }
  .shelf-tools { display: grid; gap: var(--ob-section); align-items: end; grid-template-columns: minmax(0,1fr) auto; }
  .shelf-books { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: var(--ob-section); }
  article { padding: var(--ob-space-4); border-top: 2px solid var(--ob-line); background: var(--ob-surface); align-content: start; }
  h3 { margin: 0; font: 650 1.25rem var(--ob-heading); }
  @container shelf (width < 900px) { .shelf-books { grid-template-columns: repeat(2,minmax(0,1fr)); } }
  @container shelf (width < 500px) {
    .shelf-content { padding: var(--ob-space-4); }
    .shelf-books, .shelf-tools { grid-template-columns: minmax(0,1fr); }
  }
</style>
