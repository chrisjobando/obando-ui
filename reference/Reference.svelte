<script lang="ts">
  import { onMount } from 'svelte';
  import { parallax } from '@chrisjobando/obando-ui/parallax';
  import { catalog } from './catalog';
  import Foundations from './Foundations.svelte';
  import Patterns from './navigation/Patterns.svelte';
  import navigationSource from './navigation/Navigation.svelte?raw';
  import { version } from '../package.json';

  const groups = [...new Set(catalog.map(item => item.group))];
  const system = matchMedia('(prefers-color-scheme: dark)');
  const cssImport = "import '@chrisjobando/obando-ui/style.css';";
  let dark = $state(system.matches);
  let query = $state('');
  let reset = $state(0);
  let feedback = $state('');
  let timer: ReturnType<typeof setTimeout>;
  let codeBlock = $state<HTMLElement>();
  let main: HTMLElement;

  function pageName(hash: string) {
    if (hash.split('/')[0] === 'Navigation') return 'Navigation';
    return hash === 'Foundations' || catalog.some(item => item.name === hash) ? hash : 'Button';
  }
  let hash = $state(location.hash.slice(1));
  let name = $derived(pageName(hash));
  let current = $derived(catalog.find(item => item.name === name));
  let exampleSource = $derived(name === 'Navigation' ? navigationSource.trim() : current?.source);
  let matches = $derived(catalog.filter(item =>
    `${item.name} ${item.group}`.toLowerCase().includes(query.trim().toLowerCase())
  ));

  function navigate() {
    const previous = name;
    hash = location.hash.slice(1);
    if (name === 'Navigation' && previous === name) return;
    feedback = '';
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  function changeTheme() {
    dark = !dark;
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }
  onMount(() => {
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

<header class="masthead">
  <div class="brand">
    <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
      <rect x="6" y="7" width="32" height="32" rx="9" fill="var(--ob-lift)" />
      <rect x="2" y="2" width="32" height="32" rx="9" fill="var(--ob-accent)" stroke="var(--ob-line)" />
      <circle cx="18" cy="18" r="8" fill="none" stroke="var(--ob-on-accent)" stroke-width="4" />
    </svg>
    Obando UI <small>v{version}</small>
  </div>
  <nav aria-label="Reference sections">
    <a href="#Foundations" aria-current={name === 'Foundations' ? 'page' : undefined}>Foundations</a>
    <a href="#Navigation" aria-current={name === 'Navigation' ? 'page' : undefined}>Navigation</a>
    <button class="quiet" onclick={changeTheme} aria-pressed={dark}>
      {#if dark}
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z"/></svg>
      {:else}
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/></svg>
      {/if}
      Dark mode
    </button>
  </nav>
</header>

<div class="book">
  <nav class="index" aria-label="Component index">
    <div class="index-title">Components <span>{catalog.length}</span></div>
    <input class="ob-control" type="search" placeholder="Find a component" aria-label="Find a component" bind:value={query} />
    {#each groups as group (group)}
      {@const items = matches.filter(item => item.group === group)}
      {#if items.length}
        <h2>{group}</h2>
        {#each items as item (item.name)}
          <a href="#{item.name}" aria-current={name === item.name ? 'page' : undefined}>{item.name}</a>
        {/each}
      {/if}
    {/each}
    {#if !matches.length}
      <p role="status">No matches.</p>
      <button class="quiet" onclick={() => query = ''}>Clear search</button>
    {/if}
  </nav>
  <nav class="mobile-index" aria-label="Component index">
    <label for="explore">Explore</label>
    <select id="explore" class="ob-control" value={name} onchange={(e) => location.hash = e.currentTarget.value}>
      <option>Foundations</option>
      <option value="Navigation">Navigation patterns</option>
      {#each groups as group (group)}
        <optgroup label={group}>
          {#each catalog.filter(item => item.group === group) as item (item.name)}
            <option>{item.name}</option>
          {/each}
        </optgroup>
      {/each}
    </select>
  </nav>
  <main tabindex="-1" bind:this={main}>
    {#if current}
      {@const Example = current.demo}
      <div class="heading"><h1>{name}</h1><span>{current.group}</span></div>
      <p class="description">{current.description}</p>
      <section class="live" aria-label="Live example">
        <div class="strip"><h2>Live example</h2>
          <button class="quiet" onclick={() => reset++}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></svg>Reset
          </button>
        </div>
        <div class="play ob-depth">
          <div class="ob-dots" aria-hidden="true" use:parallax></div>
          <div class="example">
            {#key `${name}:${reset}`}<Example />{/key}
          </div>
        </div>
      </section>
      <div class="keyboard">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h.1m4 0h.1m4 0h.1m4 0h.1M6 12h.1m4 0h.1m4 0h.1m4 0h.1M8 15h8"/></svg>
        <p><strong>Keyboard</strong> {current.keyboard}</p>
      </div>
    {:else if name === 'Navigation'}
      <Patterns {hash} />
    {:else}
      <Foundations />
    {/if}
    {#if exampleSource}
      <section class="source" aria-label="Svelte example">
        <div class="strip"><h2>{name}.svelte</h2>
          <button class="quiet" onclick={copy}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16q-1 0-1-2V5q0-2 2-2h9q2 0 2 1"/></svg>
            Copy code
          </button>
        </div>
        <div class="feedback" role="status">{feedback}</div>
        <pre><code bind:this={codeBlock}>{exampleSource}</code></pre>
      </section>
      <p class="installation">Import once in your app layout: <code>{cssImport}</code></p>
    {/if}
  </main>
</div>
