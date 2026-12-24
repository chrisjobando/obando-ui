<script lang="ts">
  import { onDestroy, type ComponentProps } from 'svelte';
  import Button from '../src/lib/Button.svelte';
  import RecoveryAction from '../src/lib/RecoveryAction.svelte';
  import { initialComics } from './model';

  const [comic] = initialComics;
  const outcomes = ['Success', 'Rejected', 'Unconfirmed'] as const;
  type Outcome = typeof outcomes[number];

  let outcome = $state<Outcome>('Success');
  let phase = $state<ComponentProps<typeof RecoveryAction>['phase']>('ready');
  let attempts = $state(0);
  let hasRejected = false;
  let deliveredAttempt: number | undefined;
  let timer: number | undefined;

  function stopTimer() {
    if (timer !== undefined) window.clearTimeout(timer);
    timer = undefined;
  }
  onDestroy(stopTimer);

  function choose(next: Outcome) {
    if (next === outcome) return;
    stopTimer();
    outcome = next;
    phase = 'ready';
    attempts = 0;
    hasRejected = false;
    deliveredAttempt = undefined;
  }

  function send() {
    attempts++;
    phase = 'pending';
    timer = window.setTimeout(() => {
      if (outcome === 'Rejected' && !hasRejected) {
        hasRejected = true;
        phase = 'rejected';
        return;
      }
      // A lost acknowledgement hides the receipt, not the delivery.
      deliveredAttempt = attempts;
      phase = outcome === 'Unconfirmed' ? 'unconfirmed' : 'success';
    }, 1500);
  }

  function check() {
    phase = 'checking';
    timer = window.setTimeout(() => {
      phase = deliveredAttempt === attempts ? 'success' : 'unconfirmed';
    }, 1000);
  }

  function cancel() {
    stopTimer();
    phase = phase === 'checking' ? 'unconfirmed' : 'cancelled';
  }
</script>

<div class="experiment-panel">
  <div class="experiment-row">
    <strong>First send</strong>
    <div class="experiment-options" role="group" aria-label="First send">
      {#each outcomes as option (option)}
        <Button variant="secondary" aria-pressed={option === outcome} onclick={() => choose(option)}>
          {option}
        </Button>
      {/each}
    </div>
  </div>
  <div class="experiment-row">
    <div>
      <strong>{comic.title}</strong>
      <p class="experiment-note">{comic.publisher} · To Mara</p>
    </div>
    <span class="experiment-note">Send attempts: {attempts}</span>
  </div>
  <RecoveryAction {phase} label="Send recommendation" pendingLabel="Sending…" successLabel="Sent"
    onaction={send} oncheck={check} oncancel={cancel}>
    {#if phase === 'ready'}
      Local simulation. No message will leave this page.
    {:else if phase === 'pending'}
      Sending {comic.title} to Mara…
    {:else if phase === 'cancelled'}
      Send cancelled. Nothing was sent.
    {:else if phase === 'rejected'}
      Comic Desk rejected the recommendation. Nothing was sent. It’s safe to retry.
    {:else if phase === 'unconfirmed'}
      Delivery unconfirmed. Check the original send to avoid a duplicate.
    {:else if phase === 'checking'}
      Checking the original send without sending again…
    {:else if outcome === 'Unconfirmed'}
      Confirmed: Mara received the original recommendation. No second send.
    {:else}
      Recommendation sent to Mara.
    {/if}
  </RecoveryAction>
</div>
