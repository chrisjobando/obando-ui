<script lang="ts">
  import { TopNav } from '@chrisjobando/obando-ui/svelte';

  const items = [
    { label: 'Library', href: '#library' },
    { label: 'Reading list', href: '#reading-list' },
    { label: 'Activity', href: '#activity' }
  ];
  let current = $state(items[0].href);

  function onNavigate(item: { href: string }, event: MouseEvent) {
    event.preventDefault();
    current = item.href;
  }
</script>

<TopNav label="Reading Room header" {items} {current} {onNavigate} />
