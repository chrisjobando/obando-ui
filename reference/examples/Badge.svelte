<script lang="ts">
  import { Accordion, Badge, BottomNav, Button, Dropdown, TabGroup } from '@chrisjobando/obando-ui/svelte';

  let count = $state(17);
  let inboxOpen = $state(false);
  const items = [
    { label: 'Library', href: './style-lab.html#navigation', icon: 'M4 4v16M8 4v16M12 6v14M16 5l4 15' },
    { label: 'Activity', href: './style-lab.html#navigation/activity', icon: 'M2 12h5l3-9 4 18 3-9h5', badge: { count: 3 } }
  ];
  let current = $state(items[0].href);
  const tabs = [
    { value: 'loans', label: 'Loans', content: loans },
    { value: 'holds', label: 'Holds', badge: { count: 2 }, content: holds }
  ];

  function onNavigate(item: { href: string }, event: MouseEvent) {
    event.preventDefault();
    current = item.href;
  }
</script>

{#snippet summary()}
  <span class="ob-badged-label">Auto-renewal <Badge label="New" /></span>
{/snippet}

{#snippet renewal()}
  <p>Loans now renew automatically unless another reader has placed a hold.</p>
{/snippet}

{#snippet loans()}
  <p>Your next book is due Friday.</p>
{/snippet}

{#snippet holds()}
  <p>One book is ready for pickup. The other is still on loan.</p>
{/snippet}

<div class="ob-stack">
  <div class="ob-cluster">
    <Button aria-expanded={inboxOpen} onclick={() => inboxOpen = !inboxOpen}>
      <span class="ob-badged-label">Inbox <Badge {count} /></span>
    </Button>
    <Button variant="secondary" aria-pressed={count === 12345}
      onclick={() => count = count === 17 ? 12345 : 17}>Large count</Button>
    <Dropdown label="Alerts, new activity" variant="secondary" chevron={false}>
      {#snippet trigger()}
        <Badge dot="New activity">
          <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 12V9a7 7 0 0 1 14 0v3l2 5H3l2-5ZM10 20q2 3 4 0" />
          </svg>
        </Badge>
      {/snippet}
      <p>Your hold is ready at the main desk.</p>
    </Dropdown>
  </div>
  {#if inboxOpen}
    <p>Latest message: The library is open late on Thursday.</p>
  {/if}
  <Accordion items={[{ id: 'renewal', label: 'Auto-renewal New', summary, content: renewal }]} />
  <TabGroup label="My books" {tabs} />
  <BottomNav label="Reading Room notifications" {items} {current} {onNavigate} />
</div>
