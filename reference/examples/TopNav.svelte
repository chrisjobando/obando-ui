<script lang="ts">
  import { TopNav } from '@chrisjobando/obando-ui/svelte';

  const items = [
    { label: 'Library', href: './style-lab.html#navigation' },
    { label: 'Reading list', href: './style-lab.html#navigation/reading-list' },
    { label: 'Activity', href: './style-lab.html#navigation/activity' }
  ];
  let current = $state(items[0].href);

  function onNavigate(item: { href: string }, event: MouseEvent) {
    event.preventDefault();
    current = item.href;
  }
</script>

<TopNav label="Reading Room header" {items} {current} {onNavigate} />
