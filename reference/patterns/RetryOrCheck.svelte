<script lang="ts">
  import { RecoveryAction } from '@chrisjobando/obando-ui/svelte';

  let { choice }: { choice: string } = $props();
  const messages = {
    ready: 'Local simulation. No real hold will be placed.',
    pending: 'Requesting a hold…',
    cancelled: 'Request cancelled. No hold was placed.',
    rejected: 'Request rejected. No hold was placed. It’s safe to retry.',
    unconfirmed: 'No reply received. Check the original hold request.',
    checking: 'Looking up the original request…',
    success: 'The library confirmed your hold.'
  };

  // Retry: the library rejects the first request. Check status: its reply never arrives.
  const replyLost = $derived(choice === 'check');
  // Each approach starts from a new request.
  let phase = $derived.by((): keyof typeof messages => { void choice; return 'ready'; });
  let attempts = $derived.by(() => { void choice; return 0; });
  let result = $derived.by((): 'rejected' | 'held' | undefined => { void choice; return undefined; });
  let timer: ReturnType<typeof setTimeout> | undefined;
  $effect(() => {
    void choice;
    return () => clearTimeout(timer);
  });

  function reserve() {
    attempts++;
    phase = 'pending';
    timer = setTimeout(() => {
      if (!replyLost && !result) {
        result = 'rejected';
        phase = 'rejected';
        return;
      }
      // The library placed the hold even if its reply never arrived.
      result = 'held';
      phase = replyLost ? 'unconfirmed' : 'success';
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
  <div class="ob-cluster">
    <strong>The Last Orbit</strong>
    <span>Hold attempts: {attempts}</span>
  </div>
  <RecoveryAction {phase} label="Place hold" pendingLabel="Requesting…" successLabel="On hold"
    onaction={reserve} oncheck={check} oncancel={cancel}>
    {messages[phase]}
  </RecoveryAction>
</div>
