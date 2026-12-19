<script lang="ts">
  import { Select } from '@chrisjobando/obando-ui/svelte';
  import Navigation from './Navigation.svelte';

  let { hash }: { hash: string } = $props();
  const patterns = [
    ['morph', 'Morphing navigation', 'Expand the button into a compact list when space is tight.'],
    ['top', 'Top morphing navigation', 'Group a few primary links around a centered header control.'],
    ['layered', 'Layered drawer', 'Use stacked edges to distinguish a temporary panel from the page below.'],
    ['right', 'Right side drawer', 'Keep the left edge of the page in view while browsing related sections.'],
    ['bottom', 'Bottom morphing navigation', 'Keep the toggle within thumb reach and unfold links above it.'],
    ['serif', 'Serif side drawer', 'Give short chapter titles room to breathe in an editorial index.'],
    ['diagonal', 'Diagonal full screen', 'Fill the preview for a focused section change. Keep the close control in place.'],
    ['minimal', 'Minimal top morph', 'Reveal a slim link bar in a quiet header. Links wrap below Menu on narrow screens.'],
    ['drop', 'Page drop navigation', 'Lower the page to uncover the index behind it without shifting nearby content.'],
    ['push', 'Push-down drawer', 'Make room above the page when links should never cover the content.']
  ] as const;
  const options = patterns.map(([value, label]) => ({ value, label }));
  let selected = $state<string>(patterns[0][0]);
  let pattern = $derived(patterns.find(([value]) => value === selected)!);

  const pages = [
    { label: 'Heading', href: '#Navigation', sample: 'Aa', face: 'Outfit', font: 'var(--ob-heading)' },
    { label: 'Body', href: '#Navigation/Body', sample: 'Gg', face: 'IBM Plex Sans', font: 'var(--ob-body)' },
    { label: 'Serif', href: '#Navigation/Serif', sample: 'Rr', face: 'Georgia', font: 'Georgia, serif' },
    { label: 'Mono', href: '#Navigation/Mono', sample: '01', face: 'Consolas', font: 'Consolas, monospace' }
  ];
  let page = $derived(pages.find(item => item.href === `#${hash}`) ?? pages[0]);
</script>

<h1>Navigation patterns</h1>
<p class="description">Choose one of ten patterns, then open Menu to browse type specimens.</p>

<section class="live" aria-label="Navigation preview">
  <div class="picker">
    <Select label="Pattern" {options} bind:value={selected} />
    <p>{pattern[2]}</p>
  </div>
  {#key selected}
    <Navigation variant={pattern[0]} label="Type specimens" links={pages} current={page.href}>
      <div class="specimen ob-depth" aria-live="polite" aria-atomic="true">
        <div class="ob-dots" aria-hidden="true"></div>
        <div class="sample" aria-hidden="true" style:font-family={page.font}>{page.sample}<span>.</span></div>
        <h2>{page.face}</h2>
        <p>{page.label} · 0{pages.indexOf(page) + 1} / 04</p>
      </div>
    </Navigation>
  {/key}
</section>
<p class="keyboard"><span><strong>Keyboard</strong> Enter or Space toggles Menu. Tab moves through the links and out of the preview. Escape returns focus to Menu.</span></p>
<p class="usage">Save the shared example as <code>Navigation.svelte</code>. Set <code>current</code> to the active link’s href and leave room for Menu along the chosen edge. These menus don’t trap focus. For a modal overlay, use <a href="#Drawer">Drawer</a>.</p>
<pre class="usage"><code>{`<Navigation variant="${pattern[0]}" label="Sections" current="/"
  links={[{ label: 'Home', href: '/' }, { label: 'Work', href: '/work' }]}>
  <section style="padding: 5rem 1rem"><h1>Home</h1></section>
</Navigation>`}</code></pre>

<style>
  .live { overflow: clip; }
  .picker {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    padding: var(--ob-space-4);
    gap: var(--ob-gap) var(--ob-section);
    border-bottom: 1px solid var(--ob-line);
  }
  .picker :global(.ob-field) { flex: 1 1 17rem; }
  .picker p { flex: 2 1 20rem; display: grid; align-items: center; min-height: 44px; }
  .picker p, .specimen p, .usage { color: var(--ob-muted); font-size: .925rem; }
  .specimen {
    display: grid;
    align-content: center;
    justify-items: center;
    padding: 5rem 1rem;
  }
  .sample { font-size: clamp(5rem, 20cqi, 9rem); line-height: 1; letter-spacing: -.06em; }
  .sample span { color: var(--ob-focus); }
  .specimen h2 { margin-top: var(--ob-space-4); font-size: 1.5rem; }
  .usage { white-space: pre-wrap; overflow-wrap: anywhere; margin-bottom: var(--ob-gap); }
  .usage a { color: var(--ob-focus); text-decoration: underline; }
</style>
