<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import Button from './Button.svelte';
  import Dialog from './Dialog.svelte';

  type Props = {
    phase: 'ready' | 'grace' | 'expired' | 'confirmed' | 'restored';
    /** Absolute Unix time in milliseconds. Only used during grace. */
    deadline: number;
    label?: string;
    addBackLabel?: string;
    /** Providing the consequences makes removal require confirmation. */
    confirmation?: Snippet;
    disabled?: boolean;
    onremove: () => void;
    /** The owner must still validate the deadline and resolve conflicts. */
    onundo: () => void;
    onaddback: () => void;
    /** Countdown elapsed, not a request to commit. Never called on teardown. */
    onexpire: () => void;
  };

  let { phase, deadline, label = 'Remove from list', addBackLabel = 'Add back to list',
    confirmation, disabled = false, onremove, onundo, onaddback, onexpire }: Props = $props();
  const removed = $derived(phase === 'expired' || phase === 'confirmed');
  let confirming = $state(false);
  let seconds = $state(0);

  function countdown() {
    const end = deadline;
    let timer: number | undefined;
    function update() {
      const remaining = end - Date.now();
      if (!Number.isFinite(remaining) || remaining <= 0) {
        seconds = 0;
        onexpire();
        return;
      }
      seconds = Math.ceil(remaining / 1000);
      timer = window.setTimeout(update, remaining - (seconds - 1) * 1000);
    }
    untrack(update);
    return () => window.clearTimeout(timer);
  }

  function activate(event: MouseEvent & { currentTarget: HTMLButtonElement }) {
    if (phase === 'grace') {
      // A suspended tab can resume before the clock has repainted.
      if (seconds > 0 && Date.now() < deadline) onundo();
    } else if (removed) {
      onaddback();
    } else if (confirmation) {
      // Give the native dialog a return target even on pointer activation.
      event.currentTarget.focus({ preventScroll: true });
      confirming = true;
    } else {
      onremove();
    }
  }

  function confirm() {
    if (!confirming) return;
    confirming = false;
    if (!disabled && !removed && phase !== 'grace') onremove();
  }
</script>

<div class="ob-cluster actions">
  {#if phase === 'grace'}
    <span role="timer" {@attach countdown}>{seconds} s left</span>
  {/if}
  <Button {disabled} aria-disabled={phase === 'grace' && !seconds || undefined} onclick={activate}>
    {phase === 'grace' ? 'Undo' : removed ? addBackLabel : label}
  </Button>
  {#if confirmation}
    <Dialog title="{label}?" closeIcon bind:open={confirming}>
      <p>{@render confirmation()}</p>
      <div class="ob-dialog-actions">
        <Button variant="secondary" onclick={() => confirming = false}>Cancel</Button>
        <Button {disabled} onclick={confirm}>Remove</Button>
      </div>
    </Dialog>
  {/if}
</div>

<style>
  .actions { gap: var(--ob-space-2); }
  [role="timer"] { color: var(--ob-muted); font-variant-numeric: tabular-nums; }
  .actions :global(.ob-dialog-heading) { margin-bottom: 14px; }
  p { font-size: .9375rem; line-height: 1.5; margin: 0 0 var(--ob-space-5); }
  @media (max-width: 480px) {
    .actions :global(.ob-dialog) { padding: var(--ob-space-4); }
  }
</style>
