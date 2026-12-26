<script lang="ts">
  import { Button, Checkbox, SideNav } from '@chrisjobando/obando-ui/svelte';

  const libraryHref = './style-lab.html#navigation';
  let largeCount = $state(false);
  let unread: number = $derived(largeCount ? 12345 : 17);
  const commands = $derived([
    { id: 'library', label: 'Library', count: unread, icon: 'M4 4v16M8 4v16M12 6v14M16 5l4 15' },
    { id: 'reading-list', label: 'Reading list',
      icon: 'M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4-6 4Z' },
    { id: 'activity', label: 'Activity', icon: 'M2 12h5l3-9 4 18 3-9h5', disabled: true }
  ]);
  const items = $derived(commands.map(({ id, label, icon, count }) => ({
    label, icon, count, href: id === 'library' ? libraryHref : `${libraryHref}/${id}`
  })));
  let useCommands = $state(false);
  let fixed = $state(false);
  let currentCommand = $state('library');
  let current = $state(libraryHref);
  let collapsed = $state(false);

  function onNavigate(item: { href: string }, event: MouseEvent) {
    event.preventDefault();
    current = item.href;
  }
</script>

<div class="ob-stack">
  <div class="ob-cluster">
    <Checkbox label="Use commands" bind:checked={useCommands} />
    <Checkbox label="Fixed sidebar" bind:checked={fixed} />
    <Checkbox label="Large count" bind:checked={largeCount} />
  </div>
  <Button variant="secondary" disabled={unread === 0} onclick={() => unread = Math.max(0, unread - 1)}>
    Mark one read
  </Button>
  {#if useCommands}
    <SideNav mode="commands" label="Reading Room sidebar" items={commands} current={currentCommand}
      onCommand={(item) => { currentCommand = item.id; }} collapsible={!fixed} bind:collapsed />
  {:else}
    <SideNav label="Reading Room sidebar" {items} {current} {onNavigate} collapsible={!fixed} bind:collapsed />
  {/if}
</div>
