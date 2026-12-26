<script lang="ts">
  import { Button, List, RadioGroup, Skeleton } from '@chrisjobando/obando-ui/svelte';

  const uid = $props.id();
  const items = [
    { id: 'orbit', label: 'The Last Orbit', detail: 'Northstar Press', meta: '4 unread' },
    { id: 'paper', label: 'Paper City', detail: 'Field Notes Comics', meta: '8 unread' },
    { id: 'signal', label: 'Signal / Noise', detail: 'Northstar Press', meta: 'All read' },
    { id: 'night', label: 'Night Orchard', detail: 'Small Hours', meta: '2 unread' }
  ];
  const animations = [
    { value: 'dots', label: 'Breathing dots' },
    { value: 'spinner', label: 'Spinner' },
    { value: 'shimmer', label: 'Text shimmer' }
  ];
  let variant = $state<'message' | 'rows'>('message');
  let animation = $state<'dots' | 'spinner' | 'shimmer'>('dots');
  let loading = $state(true);
</script>

<div class="skeleton-demo">
  <div class="controls" onchange={() => loading = true}>
    <RadioGroup label="Loading feedback" name="{uid}-feedback" segmented
      options={[{ value: 'message', label: 'Plain message' }, { value: 'rows', label: 'Skeleton' }]}
      bind:value={variant} />
    <RadioGroup label="Message animation" name="{uid}-animation" segmented
      options={animations} disabled={variant === 'rows'} bind:value={animation} />
  </div>

  <section class="shelf ob-surface" aria-labelledby="{uid}-shelf">
    <header>
      <svg class="books" width="26" height="26" aria-hidden="true" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.75" stroke-linejoin="round">
        <path d="M3 4h4v16H3zM7 4h4v16H7zM13 6l4-1 4 14-4 1zM3 8h4m0 8h4" />
      </svg>
      <h4 id="{uid}-shelf">Comic Desk shelf</h4>
      <Button onclick={() => loading = !loading}>{loading ? 'Reveal shelf' : 'Show loading'}</Button>
    </header>
    <div class="content">
      <Skeleton label="Loading series" loadedLabel="{items.length} series loaded" {loading} {variant} {animation} rows={4}>
        <List label="Comic Desk shelf" {items} embedded />
      </Skeleton>
    </div>
  </section>
</div>

<style>
  .skeleton-demo {
    container-type: inline-size;
    inline-size: min(100%, 36rem);
    margin-inline: auto;
    overflow-wrap: anywhere;
  }
  .controls {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: end;
    gap: var(--ob-gap) var(--ob-space-5);
    margin-block-end: var(--ob-space-4);
  }
  .controls :global(legend) { margin-block-end: calc(var(--ob-gap) / 2); }
  .controls :global(.ob-segments) { display: grid; font-size: .8125rem; text-align: center; }
  .controls :global(.ob-segments > label), .controls :global(.ob-segment-ink > span) {
    min-height: 44px;
    padding-inline: var(--ob-space-1);
  }
  @container (width >= 33rem) {
    .controls { grid-template-columns: 2fr 3fr; }
  }

  .shelf {
    container-type: inline-size;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--ob-space-5);
    padding: clamp(var(--ob-space-4), 4cqi, var(--ob-space-6));
  }
  header { display: flex; align-items: center; gap: var(--ob-space-3); }
  .books { flex: none; color: var(--ob-focus); }
  h4 { margin: 0; margin-inline-end: auto; font: 600 1.25rem/1.15 var(--ob-heading); letter-spacing: -.025em; }
  header :global(.ob-button) { flex: none; }
  @container (width < 19rem) {
    .books { display: none; }
    h4 { font-size: 1.125rem; }
    header :global(.ob-button) { padding-inline: var(--ob-space-2); }
  }
  @container (width < 13rem) {
    header { flex-direction: column; align-items: stretch; }
  }
  .content {
    padding-block-start: var(--ob-space-4);
    border-block-start: 1px solid var(--ob-surface-line);
  }
</style>
