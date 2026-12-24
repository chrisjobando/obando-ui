<script lang="ts">
  import { onDestroy } from 'svelte';
  import { Button, FeedbackCaption } from '@chrisjobando/obando-ui/svelte';

  const labels = { idle: 'Save draft', sending: 'Saving…', sent: 'Saved' };
  let phase = $state<keyof typeof labels>('idle');
  let timer: ReturnType<typeof setTimeout> | undefined;

  function saveDraft() {
    if (phase !== 'idle') return;
    phase = 'sending';
    timer = setTimeout(() => {
      phase = 'sent';
      timer = setTimeout(() => phase = 'idle', 1400);
    }, 1000);
  }

  onDestroy(() => clearTimeout(timer));
</script>

<div class="ob-cluster">
  <Button
    onclick={saveDraft}
    busy={phase === 'sending'}
    disabled={phase === 'sent'}
    style="inline-size: min(9rem, 100%)"
  >
    <FeedbackCaption {phase} effect="spinner" label={labels[phase]} />
  </Button>
  <span role="status">{phase === 'idle' ? '' : labels[phase]}</span>
</div>

<style>
  [role="status"] {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
</style>
