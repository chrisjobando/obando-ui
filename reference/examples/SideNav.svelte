<script lang="ts">
  import { Checkbox, SideNav } from '@chrisjobando/obando-ui/svelte';

  const commands = [
    { id: 'library', label: 'Library', icon: 'M4 4v16M8 4v16M12 6v14M16 5l4 15' },
    { id: 'reading-list', label: 'Reading list',
      icon: 'M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4-6 4Z' },
    { id: 'activity', label: 'Activity', icon: 'M2 12h5l3-9 4 18 3-9h5', disabled: true }
  ];
  const items = commands.map(({ id, label, icon }) => ({
    label, icon, href: './style-lab.html#navigation' + (id === 'library' ? '' : `/${id}`)
  }));
  let useCommands = $state(false);
  let currentCommand = $state(commands[0].id);
  let current = $state(items[0].href);
  let collapsed = $state(false);

  function onNavigate(item: { href: string }, event: MouseEvent) {
    event.preventDefault();
    current = item.href;
  }
</script>

<div class="ob-stack">
  <Checkbox label="Use commands" bind:checked={useCommands} />
  {#if useCommands}
    <SideNav mode="commands" label="Reading Room" items={commands} current={currentCommand}
      onCommand={(item) => { currentCommand = item.id; }} bind:collapsed />
  {:else}
    <SideNav label="Reading Room" {items} {current} {onNavigate} bind:collapsed />
  {/if}
</div>
