<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import { quadIn, quadInOut } from 'svelte/easing';
  import { prefersReducedMotion } from 'svelte/motion';
  import { slide, type TransitionConfig } from 'svelte/transition';
  import Button from '../src/lib/Button.svelte';
  import { lift } from '../src/lib/lift';
  import Notice from '../src/lib/Notice.svelte';
  import Switch from '../src/lib/Switch.svelte';
  import UndoAction from '../src/lib/UndoAction.svelte';
  import { initialComics } from './model';

  const [comic, ...others] = initialComics;
  const modes = ['Undo window', 'Confirm first'] as const;
  const motions = ['Swipe', 'Fold', 'Lift'] as const;
  const graceSeconds = 10;

  let mode = $state<typeof modes[number]>('Undo window');
  let motion = $state<typeof motions[number]>('Lift');
  let slowRequested = $state(false);
  const slow = $derived(slowRequested && !prefersReducedMotion.current);
  let phase = $state<ComponentProps<typeof UndoAction>['phase']>('ready');
  let deadline = $state(0);
  const removed = $derived(phase === 'grace' || phase === 'expired' || phase === 'confirmed');
  const list = $derived(removed ? others : initialComics);

  function rowTransition(node: HTMLLIElement, selected: typeof motion): TransitionConfig {
    if (selected === 'Lift') return lift(node, { slow });
    if (prefersReducedMotion.current) return { duration: 0 };
    const durationScale = slow ? 4 : 1;
    if (selected === 'Fold') return slide(node, { duration: 220 * durationScale, easing: quadInOut });

    const slideCss = slide(node).css!;
    return {
      duration: 320 * durationScale,
      css(t, u) {
        const gap = quadInOut(Math.min(t / 0.45, 1));
        const offset = quadIn(Math.min(u / 0.6, 1));
        return `${slideCss(gap, 1 - gap)}; --undo-swipe: ${offset};`;
      }
    };
  }

  function choose(next: typeof mode) {
    if (mode === next) return;
    mode = next;
    phase = 'ready';
  }

  function remove() {
    if (mode === 'Confirm first') {
      phase = 'confirmed';
      return;
    }
    deadline = Date.now() + graceSeconds * 1000;
    phase = 'grace';
  }

  function undo() {
    if (phase === 'grace') phase = Date.now() < deadline ? 'restored' : 'expired';
  }
</script>

{#snippet confirmRemoval()}
  <strong>{comic.title}</strong> will be removed from Weekend reading. Your reading progress will be kept.
{/snippet}

<div class="experiment-panel">
  <div class="experiment-row">
    <strong>Removal</strong>
    <div class="experiment-options" role="group" aria-label="Removal">
      {#each modes as option (option)}
        <Button variant="secondary" aria-pressed={option === mode} onclick={() => choose(option)}>
          {option}
        </Button>
      {/each}
    </div>
  </div>
  <div class="experiment-row">
    <strong>{comic.title}</strong>
    <UndoAction {phase} {deadline} confirmation={mode === 'Confirm first' ? confirmRemoval : undefined}
      onremove={remove} onundo={undo} onexpire={() => phase = 'expired'} onaddback={() => phase = 'restored'} />
  </div>
  <Notice kind={phase === 'restored' ? 'success' : 'info'}>
    {#if phase === 'grace'}
      Removed {comic.title} from Weekend reading. Undo within {graceSeconds} seconds.
    {:else if phase === 'expired'}
      Undo expired. {comic.title} is still in your library. You can add it back to the list.
    {:else if phase === 'confirmed'}
      Removed {comic.title} from Weekend reading. Your reading progress is saved.
    {:else if phase === 'restored'}
      Restored {comic.title} to Weekend reading with {comic.unread} unread issues.
    {:else if mode === 'Undo window'}
      Removal takes effect immediately. You have {graceSeconds} seconds to undo it.
    {:else}
      The title stays on your list until you confirm removal.
    {/if}
  </Notice>
  <div>
    <div class="experiment-row">
      <strong>Weekend reading · {list.length} titles</strong>
      <div class="row-motion">
        <span class="experiment-note">Row motion</span>
        <div class="experiment-options" role="group" aria-label="Row motion">
          {#each motions as option (option)}
            <Button variant="secondary" aria-pressed={option === motion} onclick={() => motion = option}>
              {option}
            </Button>
          {/each}
        </div>
        <Switch label="Slow motion" disabled={prefersReducedMotion.current}
          bind:checked={() => slow, (value: boolean) => { slowRequested = value; }} />
      </div>
    </div>
    <ul aria-label="Weekend reading">
      {#each list as title (title.id)}
        <li transition:rowTransition={motion}>
          <div class="experiment-row">
            <span>{title.title}</span>
            <span class="experiment-note">{title.unread} unread</span>
          </div>
        </li>
      {/each}
    </ul>
  </div>
</div>

<style>
  .row-motion { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; min-width: 0; }
  ul { list-style: none; padding: 0; margin: 8px 0 0; }
  li { padding-block: 10px; border-top: 1px solid var(--ob-surface-line, var(--ob-line)); }
  li > .experiment-row {
    transform: translateX(calc(140px * var(--undo-swipe, 0)));
    opacity: calc(1 - var(--undo-swipe, 0));
  }
</style>
