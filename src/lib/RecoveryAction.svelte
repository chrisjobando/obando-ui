<script lang="ts">
  import { tick, type Snippet } from 'svelte';
  import { fade } from 'svelte/transition';
  import { motionTransition } from './internal/transition.js';
  import Button from './Button.svelte';
  import FeedbackCaption from './FeedbackCaption.svelte';
  import Notice from './Notice.svelte';

  type Props = {
    phase: 'ready' | 'pending' | 'cancelled' | 'rejected' | 'unconfirmed' | 'checking' | 'success';
    label: string;
    pendingLabel?: string;
    successLabel?: string;
    /** Start the operation or explicitly retry a known rejection. */
    onaction: () => void;
    /** Read the original result without repeating the operation. */
    oncheck: () => void;
    /** Offer only when the provider can stop the current work. */
    oncancel?: () => void;
    children: Snippet;
  };

  const uid = $props.id();
  let { phase, label, pendingLabel = 'Working…', successLabel = 'Done',
    onaction, oncheck, oncancel, children }: Props = $props();

  const busy = $derived(phase === 'pending' || phase === 'checking');
  const done = $derived(phase === 'success');
  const caption = $derived({
    ready: label, pending: pendingLabel, cancelled: label, rejected: 'Retry',
    unconfirmed: 'Check status', checking: 'Checking…', success: successLabel
  }[phase]);
  function recoveryFade(node: Element) {
    return motionTransition(node, fade(node, { duration: 140 }));
  }

  async function run(event: MouseEvent) {
    if (busy || done) return;
    if (phase === 'unconfirmed') oncheck();
    else onaction();

    if (event.detail === 0) {
      await tick();
      if (busy && oncancel && (document.activeElement === document.body || document.activeElement?.id === uid)) {
        document.getElementById(`${uid}-${phase}`)?.focus({ preventScroll: true });
      }
    }
  }

  // Check focus before the outgoing button becomes inert, then wait for the primary to be enabled.
  $effect.pre(() => {
    if (busy) return;
    const focused = document.activeElement;
    if (focused?.id !== `${uid}-pending` && focused?.id !== `${uid}-checking`) return;
    tick().then(() => {
      if (document.activeElement === focused || document.activeElement === document.body) {
        document.getElementById(uid)?.focus({ preventScroll: true });
      }
    });
  });
</script>

<div class="recovery">
  <div class="recovery-actions">
    <Button id={uid} {busy} aria-disabled={done || undefined} onclick={run}>
      <FeedbackCaption phase={busy ? 'sending' : done ? 'sent' : 'idle'} label={caption} />
    </Button>
    <!-- Key by operation so the outgoing label stays intact throughout the fade. -->
    {#each busy && oncancel ? [phase] : [] as operation (operation)}
      <div class="recovery-secondary" transition:recoveryFade>
        <Button id="{uid}-{operation}" variant="secondary" onclick={() => {
          if (phase === operation) oncancel?.();
        }}>
          {operation === 'checking' ? 'Stop checking' : 'Cancel'}
        </Button>
      </div>
    {/each}
  </div>
  <Notice kind={busy ? 'loading' : phase === 'rejected' ? 'error' : done ? 'success' : 'info'}>
    {@render children()}
  </Notice>
</div>

<style>
  .recovery {
    container-type: inline-size;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--ob-space-5);
  }

  .recovery-actions {
    display: grid;
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    width: min(100%, 19.5rem);
    gap: var(--ob-space-2);
  }

  .recovery-secondary {
    grid-area: 1 / 2;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }

  @container (width < 19.5rem) {
    .recovery-actions :global(.ob-button) {
      font-size: .8125rem;
      padding-inline: 5px;
      overflow-wrap: anywhere;
    }
  }

  @container (width < 16rem) {
    .recovery-actions :global(.ob-button) {
      min-block-size: calc(2lh + 18px);
    }
  }

  @container (width < 510px) {
    .recovery > :global(.ob-notice) {
      min-block-size: calc(2lh + 30px);
    }
  }

  @container (width < 300px) {
    .recovery > :global(.ob-notice) {
      min-block-size: calc(3lh + 30px);
    }
  }
</style>
