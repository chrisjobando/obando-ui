<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { Button, Switch, TextField } from '@chrisjobando/obando-ui/svelte';
  import { refinedHybrid, selectionMotion } from '@chrisjobando/obando-ui/refined';
  import logo from '../brand/glasses.svg';
  import { catalog } from './catalog';
  import Foundations from './Foundations.svelte';
  import Patterns from './navigation/Patterns.svelte';
  import navigationSource from './navigation/Navigation.svelte?raw';
  import { version } from '../package.json';

  const uid = $props.id();
  const groups = [...new Set(catalog.map(item => item.group))];
  const system = matchMedia('(prefers-color-scheme: dark)');
  const initialTheme = document.documentElement.dataset.theme;
  let dark = $state(initialTheme ? initialTheme === 'dark' : system.matches);
  let query = $state('');
  let reset = $state(0);
  let feedback = $state('');
  let timer: ReturnType<typeof setTimeout>;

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
    document.getElementById(`${uid}-main`)?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  async function clearSearch() {
    query = '';
    await tick();
    document.getElementById(`${uid}-search`)?.focus();
  }
  function changeTheme(checked: boolean) {
    dark = checked;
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
    <img src={logo} class="brand-glasses" alt="" width="72" height="30" />
    Obando UI <small>v{version}</small>
  </div>
  <nav class="ob-cluster" aria-label="Reference sections">
    <a href="#Foundations" aria-current={name === 'Foundations' ? 'page' : undefined}>Foundations</a>
    <a href="#Navigation" aria-current={name === 'Navigation' ? 'page' : undefined}>Navigation</a>
    <Switch label="Dark mode" bind:checked={() => dark, changeTheme} />
  </nav>
</header>

<div class="book">
  <nav class="index ob-refined" aria-label="Component index" use:refinedHybrid>
    <div class="index-title">Components <span>{catalog.length}</span></div>
    <TextField id="{uid}-search" type="search" label="Find a component" bind:value={query} />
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
      <div class="ob-stack">
        <p role="status">No matches.</p>
        <Button variant="secondary" onclick={clearSearch}>Clear search</Button>
      </div>
    {/if}
  </nav>
  <nav class="mobile-index ob-refined" aria-label="Component index" use:refinedHybrid>
    <label for="explore">Explore</label>
    <select id="explore" class="ob-control" value={name} {@attach selectionMotion}
      onchange={(e) => location.hash = e.currentTarget.value}>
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
  <main id="{uid}-main" tabindex="-1">
    {#if current}
      {@const Example = current.demo}
      <div class="heading"><h1>{name}</h1><span>{current.group}</span></div>
      <p class="description">{current.description}</p>
      <section class="live ob-surface" aria-label="Live example">
        <div class="strip ob-cluster ob-refined" use:refinedHybrid>
          <h2>Live example</h2>
          <Button variant="secondary" class="quiet" onclick={() => reset++}>
            <span class="ob-cluster">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></svg>Reset
            </span>
          </Button>
        </div>
        <div class="play ob-refined ob-honeycomb" use:refinedHybrid>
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
    <div class="installation">
      <p><strong>Base setup.</strong> Add this once to your layout script:
        <code>import '@chrisjobando/obando-ui/style.css';</code></p>
      {#if name !== 'Navigation'}
        <p><strong>Refined Hybrid (optional).</strong> In your layout script, import the refined styles after
          <code>style.css</code>: <code>import '@chrisjobando/obando-ui/refined.css';</code></p>
        <p>To match the component previews, wrap the example in
          <code>&lt;div class="ob-refined ob-honeycomb" use:refinedHybrid&gt;…&lt;/div&gt;</code>.
          Omit <code>ob-honeycomb</code> to skip the grid. Import the action in the wrapper’s component script:</p>
        <code>import {'{ refinedHybrid }'} from '@chrisjobando/obando-ui/refined';</code>
      {/if}
    </div>
  </main>
</div>
