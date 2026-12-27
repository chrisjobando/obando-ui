<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { MediaQuery } from 'svelte/reactivity';
  import { Button, GestureCarousel, IconButton, SearchField, Select, SideNav, Switch, TopNav } from '@chrisjobando/obando-ui/svelte';
  import { refinedHybrid, selectionMotion } from '@chrisjobando/obando-ui/refined';
  import lightLogo from '../brand/glasses-light.svg';
  import darkLogo from '../brand/glasses-dark.svg';
  import { catalog, foundationSections, groups, patterns, type GuideEntry } from './catalog';
  import { trackGuide } from './guide-scroll';
  import Foundations from './Foundations.svelte';
  import GuideExample from './GuideExample.svelte';
  import GuideOverview from './GuideOverview.svelte';
  import { version } from '../package.json';

  const uid = $props.id();
  const componentOverview = { label: 'Overview', href: '#Components' };
  const patternOverview = { label: 'Overview', href: '#Patterns' };
  const componentSection = {
    label: 'Components', href: componentOverview.href, indexLabel: 'Component index', prompt: 'Explore', links: null
  };
  const foundationSection = {
    label: 'Foundations', href: '#Foundations', indexLabel: 'Foundation topics', prompt: 'Topic', links: foundationSections
  };
  const patternSection = {
    label: 'Patterns', href: patternOverview.href, indexLabel: 'Interaction patterns', prompt: 'Pattern',
    links: [patternOverview, ...patterns]
  };
  const sections = [componentSection, foundationSection, patternSection];
  const componentOptions = [
    { value: componentOverview.href.slice(1), label: componentOverview.label },
    ...groups.map(label => ({
      label, options: catalog.filter(item => item.group === label).map(({ name }) => ({ value: name, label: name }))
    }))
  ];
  const componentCards = groups.map(heading => ({
    heading,
    cards: catalog.filter(item => item.group === heading).map(({ href, name, summary }) => ({ href, title: name, text: summary }))
  }));
  const patternCards = [{ cards: patterns.map(({ href, label, decision }) => ({ href, title: label, text: decision })) }];
  const destinations = new Set([
    componentOverview.href, patternOverview.href, ...[...catalog, ...patterns, ...foundationSections].map(item => item.href)
  ]);
  const system = matchMedia('(prefers-color-scheme: dark)');
  const forcedColors = new MediaQuery('(forced-colors: active)');
  const initialTheme = document.documentElement.dataset.theme;
  let dark = $state(initialTheme ? initialTheme === 'dark' : system.matches);
  let query = $state('');
  const motionReason = $derived([
    prefersReducedMotion.current && 'prefers reduced motion',
    forcedColors.current && 'uses forced colors'
  ].filter(Boolean).join(' and '));
  let momentum = $state(true);
  let scroller: ReturnType<typeof trackGuide>;

  function destination(href: string) {
    return destinations.has(href) ? href : componentSection.href;
  }
  let hash = $state(destination(location.hash));
  const pattern = $derived(patterns.find(item => item.href === hash));
  const foundation = $derived(foundationSections.find(item => item.href === hash));
  const overview = $derived(hash === componentOverview.href || hash === patternOverview.href);
  const section = $derived(pattern || hash === patternOverview.href ? patternSection : foundation ? foundationSection : componentSection);
  const name = $derived(hash.slice(1));
  const options = $derived(section.links?.map(({ href, label }) => ({ value: href.slice(1), label })) ?? componentOptions);
  type Slide = { id: string; label: string; entry: GuideEntry };
  const slides: Slide[] = $derived((section === patternSection ? patterns : catalog)
    .map(entry => ({ id: entry.href, label: entry.label, entry })));
  const index = $derived(slides.findIndex(item => item.id === hash));
  const itemName = $derived(pattern ? 'pattern' : 'component');
  const topic = $derived(foundation?.href === foundationSection.href ? undefined : foundation);
  const title = $derived(pattern ? `${pattern.label} · Patterns` : topic ? `${topic.label} · Foundations` : name);
  let term = $derived(query.trim().toLowerCase());
  let categorySearch = $derived(catalog.some(item => item.category.toLowerCase() === term));
  let matches = $derived(catalog.filter(item =>
    categorySearch ? item.category.toLowerCase() === term
      : `${item.name} ${item.group} ${item.category}`.toLowerCase().includes(term)
  ));

  function revealCurrent() {
    // Keep the document and keyboard focus in place while revealing the link.
    const list = document.getElementById(`${uid}-groups`);
    const link = list?.querySelector('a[aria-current="page"]');
    if (!list || !link || !list.clientHeight) return;
    const top = list.getBoundingClientRect().top + list.clientTop;
    const bottom = top + list.clientHeight;
    const bounds = link.getBoundingClientRect();
    if (bounds.top < top) list.scrollTop -= Math.ceil(top - bounds.top);
    else if (bounds.bottom > bottom) list.scrollTop += Math.ceil(bounds.bottom - bottom);
  }
  function notifyPreview() {
    // History API writes don't fire hashchange. Only signal the opted-in, same-origin frame.
    const frame = window.frameElement;
    if (frame?.hasAttribute('data-ob-guide-preview')) frame.dispatchEvent(new Event('ob-guide-hashchange'));
  }
  async function followScroll(href: string) {
    // A native link can change the URL before its hashchange event arrives.
    if (destination(location.hash) !== hash) return;
    hash = href;
    if (location.hash !== href) history.replaceState(history.state, '', href);
    notifyPreview();
    await tick();
    revealCurrent();
  }
  async function navigate(href: string, push = false, fromTrack = false) {
    const previous = section;
    const repeat = href === hash;
    hash = destination(href);
    if (push && location.hash !== hash) history.pushState(null, '', hash);
    notifyPreview();
    if (section === componentSection && !matches.some(item => item.href === hash)) query = '';
    await tick();
    scroller.go(foundation?.href, push && section === previous);
    if (!foundation && !fromTrack) {
      const article = document.getElementById(name);
      if (repeat) article?.scrollIntoView({ block: 'start', behavior: 'instant' });
      article?.focus({ preventScroll: true });
    }
    revealCurrent();
  }
  function changeSlide(next: number | undefined) {
    if (next === undefined || next === index) return;
    void navigate(slides[next].id, true, true);
  }
  function followLink(item: { href: string }, event: MouseEvent) {
    event.preventDefault();
    void navigate(item.href, true);
  }
  async function updateSearch(value: string) {
    const wasSearching = !!term;
    query = value;
    await tick();
    if (!term) {
      if (wasSearching) revealCurrent();
      return;
    }
    const list = document.getElementById(`${uid}-groups`);
    if (list) list.scrollTop = 0;
  }
  function changeTheme(checked: boolean) {
    dark = checked;
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }
  onMount(() => {
    const main = document.getElementById(`${uid}-main`)!;
    const root = document.documentElement;
    // Destination headings only show focus after keyboard input, not on load, a click or Back.
    const input = (event: Event) => {
      root.dataset.guideInput = event.type === 'keydown' ? 'keyboard' : 'pointer';
    };
    window.addEventListener('keydown', input, true);
    window.addEventListener('pointerdown', input, true);
    scroller = trackGuide(main, followScroll, () => momentum && !motionReason && !main.closest('[data-ob-motion="off"]'));
    const initial = hash;
    scroller.go(foundation?.href, false, false);
    revealCurrent();
    // Browser scroll anchoring can shift the first destination as the embedded fonts settle.
    void document.fonts.ready.then(() => {
      if (main.isConnected && hash === initial) {
        if (foundation) scroller.go(initial, false, false);
        revealCurrent();
      }
    });
    const follow = () => {
      if (!document.documentElement.dataset.theme) dark = system.matches;
    };
    system.addEventListener('change', follow);
    return () => {
      system.removeEventListener('change', follow);
      window.removeEventListener('keydown', input, true);
      window.removeEventListener('pointerdown', input, true);
      scroller.destroy();
    };
  });
</script>

<svelte:head><title>{title} · Obando UI</title></svelte:head>
<svelte:window onhashchange={() => navigate(location.hash)} />

<header class="masthead ob-cluster" use:refinedHybrid>
  <div class="brand">
    <img src={dark ? darkLogo : lightLogo} class="brand-glasses" alt="" width="72" height="30" />
    Obando UI <small>v{version}</small>
  </div>
  <div class="header-tools ob-cluster">
    <TopNav label="Reference sections" items={sections} current={section.href} onnavigate={followLink} />
    <Switch label="Dark mode" bind:checked={() => dark, changeTheme} />
  </div>
</header>

<div class="book">
  <aside class="index" aria-label={section.indexLabel} use:refinedHybrid>
    <div class="index-search">
      <div class="index-title">{section.label} <span>{section === patternSection ? patterns.length : section.links?.length ?? catalog.length}</span></div>
      {#if section === componentSection}
        <SearchField id="{uid}-search" label="Find a component" bind:value={() => query, updateSearch}
          count={term ? matches.length : undefined} resultLabel={matches.length === 1 ? 'component' : 'components'} />
      {/if}
    </div>
    <div class="index-groups" id="{uid}-groups">
      {#if section.links}
        <div class="index-group">
          <SideNav label={section.indexLabel} collapsible={false} items={section.links} current={hash} onnavigate={followLink} />
        </div>
      {:else}
        {#if !term}
          <div class="index-group">
            <SideNav label="Components overview" collapsible={false} items={[componentOverview]} current={hash} onnavigate={followLink} />
          </div>
        {/if}
        {#each groups as group, index (group)}
          {@const items = matches.filter(item => item.group === group)}
          {#if items.length}
            <section class="index-group" aria-labelledby="{uid}-group-{index}">
              <h2 id="{uid}-group-{index}">{group} <span class="index-count">{items.length}</span></h2>
              <SideNav label={group} collapsible={false} {items} current={hash} onnavigate={followLink} />
            </section>
          {/if}
        {/each}
        {#if !matches.length}
          <p role="status">No matches.</p>
        {/if}
      {/if}
    </div>
  </aside>
  <nav class="mobile-index" aria-label={section.indexLabel} use:refinedHybrid>
    <Select id="explore" label={section.prompt} {options} value={name} {@attach selectionMotion}
      onchange={event => navigate(`#${event.currentTarget.value}`, true)} />
  </nav>
  <main id="{uid}-main" class={{ paged: !foundation && !overview }}>
    {#if foundation}
      <Foundations />
    {:else if hash === componentOverview.href}
      <GuideOverview id="Components" title="Components" groups={componentCards}
        description="Every component page has a live example, keyboard guidance and Svelte source you can copy. Pick one to start, then scroll or use Next to keep reading." />
    {:else if overview}
      <GuideOverview id="Patterns" title="Patterns" groups={patternCards}
        description="Each pattern starts with a common situation and compares ways to handle it. Choose an approach on the page and the live example switches to match." />
    {:else}
      <h1 class="guide-title">{section.label}</h1>
      {#key section}
        <div class="guide-pages" data-ob-motion={momentum && !motionReason ? 'on' : 'off'}>
          <GestureCarousel label={section.label} orientation="vertical" pageScroll {slides} bind:index={() => index, changeSlide}>
            {#snippet slide(item: Slide, i: number)}
              {@const position = `${i + 1} / ${slides.length}`}
              {@const next = slides[i + 1]}
              {@const advance = next ? () => navigate(next.id, true) : undefined}
              <GuideExample entry={item.entry} bind:momentum {motionReason}>
                {#snippet navigation()}
                  <div class="guide-paging ob-cluster" role="group" aria-label="Browse {section.label}">
                    <IconButton class="ob-inline-icon" label="Previous {itemName}" disabled={i === 0}
                      onclick={() => navigate(slides[i - 1].id, true)}>
                      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m5 15 7-7 7 7" /></svg>
                    </IconButton>
                    <span>{position}</span>
                    <IconButton class="ob-inline-icon" label="Next {itemName}" disabled={!next} onclick={advance}>
                      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m5 9 7 7 7-7" /></svg>
                    </IconButton>
                  </div>
                {/snippet}
                {#snippet continuation()}
                  {#if next}
                    <div class="guide-next ob-cluster">
                      <span>{position}</span>
                      <span>Scroll again to continue</span>
                      <Button variant="secondary" class="quiet" onclick={advance}>
                        <span class="ob-cluster">
                          Next: {next.label}
                          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 4v16m-7-7 7 7 7-7" /></svg>
                        </span>
                      </Button>
                    </div>
                  {/if}
                {/snippet}
              </GuideExample>
            {/snippet}
          </GestureCarousel>
        </div>
      {/key}
    {/if}
  </main>
</div>
