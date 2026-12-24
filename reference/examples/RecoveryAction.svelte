<script lang="ts">
  import { onDestroy } from 'svelte';
  import { Button, RecoveryAction } from '@chrisjobando/obando-ui/svelte';

  const outcomes = ['Rejected', 'Lost acknowledgment'] as const;
  type Outcome = typeof outcomes[number];
  const messages = {
    ready: 'Local simulation. No real hold will be placed.',
    pending: 'Requesting a hold…',
    cancelled: 'Request cancelled. No hold was placed.',
    rejected: 'Request rejected. No hold was placed. It’s safe to retry.',
    unconfirmed: 'No reply received. Check the original hold request.',
    checking: 'Looking up the original request…',
    success: 'The library confirmed your hold.'
  };

  let outcome = $state<Outcome>('Rejected');
  let phase = $state<keyof typeof messages>('ready');
  let attempts = $state(0);
  let result: 'rejected' | 'held' | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  onDestroy(() => clearTimeout(timer));

  function choose(next: Outcome) {
    if (next === outcome) return;
    clearTimeout(timer);
    outcome = next;
    phase = 'ready';
    attempts = 0;
    result = undefined;
  }

  function reserve() {
    attempts++;
    phase = 'pending';
    timer = setTimeout(() => {
      if (outcome === 'Rejected' && !result) {
        result = 'rejected';
        phase = 'rejected';
        return;
      }
      // The library placed the hold even if its reply never arrived.
      result = 'held';
      phase = outcome === 'Lost acknowledgment' ? 'unconfirmed' : 'success';
    }, 1500);
  }

  function check() {
    phase = 'checking';
    timer = setTimeout(() => {
      phase = result === 'held' ? 'success' : 'unconfirmed';
    }, 1000);
  }

  function cancel() {
    // In this simulation the write only happens when its timer fires.
    clearTimeout(timer);
    phase = phase === 'checking' ? 'unconfirmed' : 'cancelled';
  }
</script>

<div class="ob-stack">
  <div class="ob-cluster" role="group" aria-label="First request">
    {#each outcomes as option (option)}
      <Button variant="secondary" aria-pressed={option === outcome} onclick={() => choose(option)}>
        {option}
      </Button>
    {/each}
  </div>
  <div class="ob-cluster">
    <strong>The Last Orbit</strong>
    <span>Hold attempts: {attempts}</span>
  </div>
  <RecoveryAction {phase} label="Place hold" pendingLabel="Requesting…" successLabel="On hold"
    onaction={reserve} oncheck={check} oncancel={cancel}>
    {messages[phase]}
  </RecoveryAction>
</div>
