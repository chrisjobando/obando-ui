<script lang="ts">
  import { NavDrawer } from '@chrisjobando/obando-ui/svelte';

  const items = [
    { label: 'Library', href: './style-lab.html#navigation', icon: 'M4 4v16M8 4v16M12 6v14M16 5l4 15' },
    { label: 'Reading list', href: './style-lab.html#navigation/reading-list',
      icon: 'M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4-6 4Z' },
    { label: 'Activity', href: './style-lab.html#navigation/activity', icon: 'M2 12h5l3-9 4 18 3-9h5' }
  ];
  let current = $state(items[0].href);
  let open = $state(false);

  function onNavigate(item: { href: string }, event: MouseEvent) {
    event.preventDefault();
    current = item.href;
  }
</script>

<div style="position: relative; min-height: 18rem">
  <NavDrawer label="Reading Room" {items} {current} {onNavigate} bind:open />
  <p aria-live="polite">{items.find(item => item.href === current)?.label}</p>
</div>
