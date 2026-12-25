<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { Button, RadioGroup, SideNav, Switch, TextField, TopNav } from '@chrisjobando/obando-ui/svelte';
  import { refinedHybrid, selectionMotion } from '@chrisjobando/obando-ui/refined';
  import lightLogo from '../brand/glasses-light.svg';
  import darkLogo from '../brand/glasses-dark.svg';
  import { catalog, groups } from './catalog';
  import Foundations from './Foundations.svelte';
  import { version } from '../package.json';

  const uid = $props.id();
  const sections = [
    { label: 'Components', href: '#Button' },
    { label: 'Foundations', href: '#Foundations' }
  ];
  const system = matchMedia('(prefers-color-scheme: dark)');
  const initialTheme = document.documentElement.dataset.theme;
  let dark = $state(initialTheme ? initialTheme === 'dark' : system.matches);
  let query = $state('');
  let reset = $state(0);
  let feedback = $state('');
  let exampleStyle = $state('refined');
  const exampleStyles = [
    { label: 'Base', value: 'base' },
    { label: 'Refined', value: 'refined' }
  ];
  let timer: ReturnType<typeof setTimeout>;

  function pageName() {
    const hash = location.hash.slice(1);
    return hash === 'Foundations' || catalog.some(item => item.name === hash) ? hash : 'Button';
  }
  let name = $state(pageName());
  let current = $derived(catalog.find(item => item.name === name));
  let exampleSource = $derived(current?.source);
  let term = $derived(query.trim().toLowerCase());
  let categorySearch = $derived(catalog.some(item => item.category.toLowerCase() === term));
  let matches = $derived(catalog.filter(item =>
    categorySearch ? item.category.toLowerCase() === term
      : `${item.name} ${item.group} ${item.category}`.toLowerCase().includes(term)
  ));

  async function revealCurrent() {
    if (!current) return;
    await tick();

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
  function navigate() {
    name = pageName();
    if (current && !matches.includes(current)) query = '';
    void revealCurrent();
    feedback = '';
    document.getElementById(`${uid}-main`)?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  async function updateSearch(value: string) {
    const wasSearching = !!term;
    query = value;
    if (!term) {
      if (wasSearching) void revealCurrent();
      return;
    }
    await tick();
    const list = document.getElementById(`${uid}-groups`);
    if (list) list.scrollTop = 0;
  }
  async function clearSearch() {
    updateSearch('');
    await tick();
    document.getElementById(`${uid}-search`)?.focus();
  }
  function changeTheme(checked: boolean) {
    dark = checked;
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }
  // Reattach after navigation/reset, never remount the demo for a style change.
  function previewEffects(component: string, _revision: number) {
    return (host: HTMLElement) => {
      const effects = refinedHybrid(host);
      const picker = component === 'Select' || component === 'Notice'
        ? host.querySelector<HTMLSelectElement>('select.ob-control') : null;
      const stopSelection = picker ? selectionMotion(picker) : undefined;
      return () => {
        stopSelection?.();
        effects.destroy();
      };
    };
  }
  function fitIndex(index: HTMLElement) {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const top = Math.max(10, index.getBoundingClientRect().top);
      index.style.setProperty('--index-available', `${Math.max(0, innerHeight - top - 10)}px`);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(document.querySelector('.masthead')!);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }
  onMount(() => {
    void revealCurrent();
    const follow = () => {
      if (!document.documentElement.dataset.theme) dark = system.matches;
    };
    system.addEventListener('change', follow);
    return () => {
      system.removeEventListener('change', follow);
      clearTimeout(timer);
    };
  });
  async function copy() {
    const source = exampleSource;
    if (!source) return;
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(source);
      if (source !== exampleSource) return;
      feedback = 'Copied';
    } catch {
      if (source !== exampleSource) return;
      const selection = window.getSelection();
      const codeBlock = document.getElementById(`${uid}-code`);
      if (selection && codeBlock) {
        selection.selectAllChildren(codeBlock);
        feedback = 'Code selected. Use Ctrl+C or ⌘C.';
      } else feedback = 'Clipboard unavailable. Select the code manually.';
    }
    timer = setTimeout(() => feedback = '', 4000);
  }
</script>

<svelte:head><title>{name} · Obando UI</title></svelte:head>
<svelte:window onhashchange={navigate} />

<header class="masthead ob-refined ob-cluster" use:refinedHybrid>
  <div class="brand">
    <img src={dark ? darkLogo : lightLogo} class="brand-glasses" alt="" width="72" height="30" />
    Obando UI <small>v{version}</small>
  </div>
  <div class="header-tools ob-cluster">
    <TopNav label="Reference sections" items={sections} current={current ? '#Button' : '#Foundations'} />
    <Switch label="Dark mode" bind:checked={() => dark, changeTheme} />
  </div>
</header>

<div class="book">
  <aside class="index ob-refined" aria-label="Component index" use:refinedHybrid {@attach fitIndex}>
    <div class="index-search">
      <div class="index-title">Components <span>{catalog.length}</span></div>
      <TextField id="{uid}-search" type="search" label="Find a component" bind:value={() => query, updateSearch} />
    </div>
    <div class="index-groups" id="{uid}-groups">
      {#each groups as group, index (group)}
        {@const items = matches.filter(item => item.group === group)}
        {#if items.length}
          <section class="index-group" aria-labelledby="{uid}-group-{index}">
            <h2 id="{uid}-group-{index}">{group} <span class="index-count">{items.length}</span></h2>
            <SideNav label={group} collapsible={false}
              items={items.map(item => ({ label: item.name, href: `#${item.name}` }))}
              current="#{name}" />
          </section>
        {/if}
      {/each}
      {#if !matches.length}
        <div class="ob-stack">
          <p role="status">No matches.</p>
          <Button variant="secondary" onclick={clearSearch}>Clear search</Button>
        </div>
      {/if}
    </div>
  </aside>
  {#if current}
    <nav class="mobile-index ob-refined" aria-label="Component index" use:refinedHybrid>
      <label for="explore">Explore</label>
      <select id="explore" class="ob-control" value={name} {@attach selectionMotion}
        onchange={(e) => location.hash = e.currentTarget.value}>
        {#each groups as group (group)}
          <optgroup label={group}>
            {#each catalog.filter(item => item.group === group) as item (item.name)}
              <option>{item.name}</option>
            {/each}
          </optgroup>
        {/each}
      </select>
    </nav>
  {/if}
  <main id="{uid}-main" tabindex="-1">
    {#if current}
      {@const Example = current.demo}
      <div class="heading"><h1>{name}</h1><span>{current.group}</span></div>
      <p class="description">{current.description}</p>
      <section class="live ob-surface" aria-label="Live example">
        <div class="strip ob-cluster ob-refined" use:refinedHybrid>
          <h2>Live example</h2>
          <RadioGroup label="Example style" name="{uid}-example-style" class="example-style"
            segmented options={exampleStyles} bind:value={exampleStyle} />
          <Button variant="secondary" class="quiet" onclick={() => reset++}>
            <span class="ob-cluster">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></svg>Reset
            </span>
          </Button>
        </div>
        <div class={['play', exampleStyle === 'refined' && 'ob-refined ob-honeycomb']}
          {@attach exampleStyle === 'refined' && previewEffects(name, reset)}>
          <div class="example">
            {#key `${name}:${reset}`}<Example />{/key}
          </div>
        </div>
      </section>
      <div class="keyboard">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h.1m4 0h.1m4 0h.1m4 0h.1M6 12h.1m4 0h.1m4 0h.1m4 0h.1M8 15h8"/></svg>
        <p><strong>Keyboard</strong> {current.keyboard}</p>
      </div>
    {:else}
      <Foundations />
    {/if}
    {#if exampleSource}
      <section class="source ob-surface ob-refined" aria-label="Svelte example" use:refinedHybrid>
        <div class="strip ob-cluster">
          <h2>{name}.svelte</h2>
          <Button variant="secondary" class="quiet" onclick={copy}>
            <span class="ob-cluster">
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16q-1 0-1-2V5q0-2 2-2h9q2 0 2 1"/></svg>
              Copy code
            </span>
          </Button>
        </div>
        <div class="feedback" role="status">{feedback}</div>
        <pre><code id="{uid}-code">{exampleSource}</code></pre>
      </section>
    {/if}
  </main>
</div>
