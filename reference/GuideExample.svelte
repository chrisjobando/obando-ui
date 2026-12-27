<script lang="ts">
  import { onDestroy, tick, type Snippet } from 'svelte';
  import { Button, Link, SelectableCard, Switch, Tooltip } from '@chrisjobando/obando-ui/svelte';
  import { refinedHybrid } from '@chrisjobando/obando-ui/refined';
  import type { GuideEntry } from './catalog';

  type Props = {
    entry: GuideEntry;
    momentum: boolean;
    motionReason: string;
    navigation?: Snippet;
    continuation?: Snippet;
  };
  let { entry, momentum = $bindable(), motionReason, navigation, continuation }: Props = $props();
  const uid = $props.id();
  const pattern = $derived('choices' in entry ? entry : undefined);
  const example = $derived('choices' in entry ? entry.example : entry);
  const builtWith = $derived(pattern ? pattern.components : []);
  // The chosen approach drives the pattern's live example.
  let choice = $derived(pattern?.choices[0].value ?? '');
  const motionDisabled = $derived(!!motionReason);
  const effectiveMomentum = $derived(momentum && !motionDisabled);
  let reset = $state(0);
  let codeOpen = $state(true);
  let feedback = $state('');
  let timer: ReturnType<typeof setTimeout> | undefined;
  let copyRequest = 0;

  onDestroy(() => {
    copyRequest++;
    clearTimeout(timer);
  });

  async function copy() {
    const source = example.source;
    const request = ++copyRequest;
    const isCurrent = () => request === copyRequest && source === example.source;
    clearTimeout(timer);
    feedback = '';
    try {
      await navigator.clipboard.writeText(source);
      if (!isCurrent()) return;
      feedback = 'Copied';
    } catch {
      if (!isCurrent()) return;
      codeOpen = true;
      await tick();
      if (!isCurrent()) return;
      const selection = window.getSelection();
      const codeBlock = document.getElementById(`${uid}-code`);
      if (selection && codeBlock) {
        selection.selectAllChildren(codeBlock);
        feedback = 'Code selected. Use Ctrl+C or ⌘C.';
      } else feedback = 'Clipboard unavailable. Select the code manually.';
    }
    timer = setTimeout(() => feedback = '', 4000);
  }
</script>

<article class="guide-entry" id={entry.href.slice(1)} tabindex="-1" aria-labelledby="{uid}-heading">
  <div class="heading">
    <h2 id="{uid}-heading" class="entry-title">{entry.label}</h2>
    <span>{pattern ? pattern.decision : 'group' in entry ? entry.group : ''}</span>
    {@render navigation?.()}
  </div>
  {#if pattern}
    <p class="description">{pattern.summary}</p>
    <div class="pattern-choices" role="group" aria-label={pattern.prompt}>
      {#each pattern.choices as option (option.value)}
        <SelectableCard selected={choice === option.value} onclick={() => choice = option.value}>
          <strong>{option.label}</strong> {option.detail}
        </SelectableCard>
      {/each}
    </div>
    <p class="pattern-try"><strong>Try it</strong> {pattern.tryIt}</p>
  {:else if 'description' in entry}
    <p class="description">{entry.description}</p>
  {/if}

  <section class="live ob-surface" aria-label="Live example: {entry.label}">
    <div class="strip ob-cluster" use:refinedHybrid>
      <h3>Live example</h3>
      <Tooltip class="example-motion ob-cluster">
        {#snippet trigger(describe)}
          <Switch {@attach describe} label="Momentum" disabled={motionDisabled}
            bind:checked={() => effectiveMomentum, value => momentum = value}
            aria-describedby={motionDisabled ? `${uid}-motion-hint` : undefined} />
          <span class="motion-state">{effectiveMomentum ? 'On' : 'Off'}</span>
        {/snippet}
        {#snippet text()}
          This controls guide examples and navigation. To turn off Momentum across your app,
          add <code>data-ob-motion=&quot;off&quot;</code> to <code>&lt;html&gt;</code>.
        {/snippet}
      </Tooltip>
      {#if motionDisabled}
        <span class="motion-hint" id="{uid}-motion-hint">Off: your system {motionReason}.</span>
      {/if}
      <Button variant="secondary" class="quiet" onclick={() => reset++}>
        <span class="ob-cluster">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></svg>Reset
        </span>
      </Button>
    </div>
    <div class="play ob-honeycomb" use:refinedHybrid data-ob-motion={effectiveMomentum ? 'on' : 'off'}>
      <div class="example">
        {#key reset}
          {#if 'choices' in entry}<entry.example.demo {choice} />{:else}<entry.demo />{/if}
        {/key}
      </div>
    </div>
  </section>
  <div class="keyboard">
    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h.1m4 0h.1m4 0h.1m4 0h.1M6 12h.1m4 0h.1m4 0h.1m4 0h.1M8 15h8"/></svg>
    <p><strong>Keyboard</strong> {example.keyboard}</p>
  </div>
  {#if builtWith.length}
    <div role="group" class="pattern-related ob-cluster" aria-label="Related components">
      <strong>Built with</strong>
      {#each builtWith as name (name)}
        <Link href="#{name}" standalone>{name}</Link>
      {/each}
    </div>
  {/if}
  <div class="source ob-surface">
    <div class="strip ob-cluster" use:refinedHybrid>
      <h3>{example.name}.svelte</h3>
      <div class="source-actions ob-cluster">
        <Button variant="secondary" class="quiet" aria-expanded={codeOpen} aria-controls="{uid}-source"
          onclick={() => codeOpen = !codeOpen}>
          {codeOpen ? 'Hide code' : 'Show code'}
        </Button>
        <Button variant="secondary" class="quiet" onclick={copy}>
          <span class="ob-cluster">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16q-1 0-1-2V5q0-2 2-2h9q2 0 2 1"/></svg>
            Copy code
          </span>
        </Button>
      </div>
    </div>
    <div class="feedback" role="status">{feedback}</div>
    <pre id="{uid}-source" hidden={!codeOpen}><code id="{uid}-code">{example.source}</code></pre>
  </div>
  {@render continuation?.()}
</article>
