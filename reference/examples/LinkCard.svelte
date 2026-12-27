<script lang="ts">
  import { LinkCard } from '@chrisjobando/obando-ui/svelte';

  const loans = [
    { id: 'jane-eyre', title: 'Jane Eyre', due: 'Due back Friday' },
    { id: 'little-women', title: 'Little Women', due: 'Due in 2 weeks' }
  ];
  let opened = $state('Nothing yet');

  function open(title: string, event: MouseEvent) {
    // The guide stays on this page. In an app, let the link navigate.
    event.preventDefault();
    opened = title;
  }
</script>

<div class="ob-stack">
  <div class="ob-cards" role="group" aria-label="Your loans">
    {#each loans as loan (loan.id)}
      <LinkCard href="#{loan.id}" onclick={event => open(loan.title, event)}>
        <strong>{loan.title}</strong> {loan.due}
      </LinkCard>
    {/each}
  </div>
  <span role="status">Last opened: {opened}</span>
</div>
