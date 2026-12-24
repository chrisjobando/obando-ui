<script lang="ts">
  let { phase, effect = 'spinner', label }: {
    phase: 'idle' | 'sending' | 'sent' | 'complete' | 'failed' | 'cancelled';
    effect?: 'spinner' | 'progress' | 'label';
    label: string;
  } = $props();
</script>

{#key phase}
  <span class="ob-feedback-caption" data-phase={phase} data-effect={effect}>
    {#if phase === 'sending' && effect === 'spinner'}
      <span class="ob-feedback-spinner" aria-hidden="true"></span>
    {:else if phase === 'sending' && effect === 'progress'}
      <span class="ob-feedback-progress" aria-hidden="true"></span>
    {:else if phase === 'sent' && effect !== 'label'}
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"
        stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 8l3 3 7-7" />
      </svg>
    {/if}
    {label}
  </span>
{/key}
