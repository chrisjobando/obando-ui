<script lang="ts">
  import logo from '../brand/glasses.svg';
  import ActionMenu from '../src/lib/ActionMenu.svelte';
  import BottomNav from '../src/lib/BottomNav.svelte';
  import Dialog from '../src/lib/Dialog.svelte';
  import NavDrawer from '../src/lib/NavDrawer.svelte';
  import Select from '../src/lib/Select.svelte';
  import SideNav from '../src/lib/SideNav.svelte';
  import Switch from '../src/lib/Switch.svelte';
  import TopNav from '../src/lib/TopNav.svelte';
  import { refinedHybrid } from '../src/lib/refined';
  import type { Theme } from './model';

  let { theme }: { theme: Theme } = $props();
  const layouts = [
    { value: 'top', label: 'TopNav' },
    { value: 'bottom', label: 'BottomNav' },
    { value: 'side', label: 'SideNav' },
    { value: 'drawer', label: 'NavDrawer' }
  ];
  let layout = $state('top');
  const currentLayout = $derived(layouts.find(item => item.value === layout) ?? layouts[0]);
  let collapsed = $state(false);
  let drawerOpen = $state(false);

  function syncPage() {
    hash = window.location.hash;
    drawerOpen = false;
  }

  const pages = [
    {
      label: 'Library', href: '#navigation',
      icon: 'M4 4v16M8 4v16M12 6v14M16 5l4 15',
      rows: [
        ['ST', 'Saltwater Timetables', 'Mira Vale', '68% read'],
        ['PM', 'Paper Moons of June', 'Theo Lin', '24% read'],
        ['BW', 'Borrowed Weather', 'Nell Arden', 'Finished']
      ]
    },
    {
      label: 'Reading list', href: '#navigation/reading-list',
      icon: 'M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4-6 4Z',
      rows: [
        ['LS', 'The Last Signal Box', 'Iris Hale', '312 pages'],
        ['NM', 'Night Market Atlas', 'Sam Vega', '186 pages'],
        ['FR', 'Fieldwork in Reverse', 'Jo Bell', '248 pages']
      ]
    },
    {
      label: 'Activity', href: '#navigation/activity',
      icon: 'M2 12h5l3-9 4 18 3-9h5',
      rows: [
        ['ST', 'Saltwater Timetables', 'Read 18 pages', 'Today'],
        ['LS', 'The Last Signal Box', 'Added to reading list', 'Yesterday'],
        ['BW', 'Borrowed Weather', 'Finished reading', '3 days ago']
      ]
    }
  ];
  const topItems = pages.map(({ label, href }) => ({ label, href }));
  let hash = $state(window.location.hash);
  const page = $derived(pages.find(item => item.href === hash) ?? pages[0]);
  let compact = $state(false);
  let profileOpen = $state(false);
  let preferencesOpen = $state(false);
  const actions = [
    { label: 'Profile', run: () => { profileOpen = true; } },
    { label: 'Reading preferences', run: () => { preferencesOpen = true; } }
  ];
</script>

<svelte:window onhashchange={syncPage} onpopstate={syncPage} />

<main class="studio navigation-studio" aria-label="Navigation review">
  <header class="studio-toolbar">
    <div>
      <h2>{currentLayout.label}</h2>
    </div>
    <div class="studio-tools">
      <Select label="Navigation type" options={layouts} bind:value={layout} onchange={() => { drawerOpen = false; }} />
    </div>
  </header>

  <section class="nav-demo ob-refined" data-theme={theme} data-compact={compact} use:refinedHybrid
    data-layout={layout} data-collapsed={layout === 'side' ? collapsed : undefined} aria-label="Reading room preview">
    <header class="demo-header">
      <a class="demo-brand" href="#navigation" inert={drawerOpen}>
        <img src={logo} alt="" width="60" height="26" />Reading Room
      </a>
      {#if layout === 'top'}
        <TopNav label="Reading Room" items={topItems} current={page.href} />
      {:else if layout === 'drawer'}
        <NavDrawer label="Reading Room" items={pages} current={page.href} bind:open={drawerOpen} />
      {/if}
      <div class="demo-account" inert={drawerOpen}>
        <ActionMenu label="Account" {actions} />
        <Dialog title="Profile" bind:open={profileOpen}>
          <p>Alex Rowan · alex@example.com</p>
        </Dialog>
        <Dialog title="Reading preferences" bind:open={preferencesOpen}>
          <Switch label="Compact layout" bind:checked={compact} />
        </Dialog>
      </div>
    </header>
    {#if layout === 'side'}
      <SideNav label="Reading Room" items={pages} current={page.href} bind:collapsed />
    {/if}
    <div class="demo-content ob-refined ob-honeycomb" data-theme={theme} inert={drawerOpen} use:refinedHybrid>
      <div class="demo-page">
        <h3 aria-live="polite">{page.label}</h3>
        <ul class="demo-list ob-surface">
          {#each page.rows as [initials, title, detail, meta] (title)}
            <li>
              <span class="demo-spine" aria-hidden="true">{initials}</span>
              <div><strong>{title}</strong><small>{detail}</small></div>
              <span class="demo-meta">{meta}</span>
            </li>
          {/each}
        </ul>
      </div>
    </div>
    {#if layout === 'bottom'}
      <BottomNav label="Reading Room" items={pages} current={page.href} />
    {/if}
  </section>
</main>
