<script lang="ts">
  import { onDestroy, type Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import { getTooltipGroup } from './TooltipGroup.svelte';

  type Props = {
    label: string;
    text?: string;
    /** Noninteractive trigger markup. The label remains the accessible name. */
    content?: Snippet;
    pressed?: boolean;
    onclick?: HTMLButtonAttributes['onclick'];
  };
  let { label, text, content, pressed, onclick }: Props = $props();
  const uid = $props.id();
  const group = getTooltipGroup();
  let standaloneOpen = $state(false);
  let open = $derived(group ? group.visible === uid : standaloneOpen);

  function show() {
    if (group) group.show(uid);
    else standaloneOpen = true;
  }

  function dismiss() {
    if (group) group.dismiss(uid);
    else standaloneOpen = false;
  }

  if (group) onDestroy(dismiss);

  function dismissWhileOpen(host: HTMLDivElement) {
    if (!standaloneOpen) return;
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };

    function outside(event: Event) {
      if (!event.composedPath().includes(host)) dismiss();
    }

    window.addEventListener('pointerdown', outside, options);
    window.addEventListener('focusin', outside, options);
    window.addEventListener('keydown', event => {
      if (event.key === 'Escape') dismiss();
    }, options);
    window.addEventListener('blur', dismiss, { signal: controller.signal });
    return () => controller.abort();
  }
</script>

<div class="ob-tooltip" role="group" {@attach dismissWhileOpen}
  onpointerenter={event => { if (event.pointerType !== 'touch') group?.enter(uid); }}
  onpointerleave={event => {
    if (event.pointerType === 'touch') return;
    if (group) group.leave(uid);
    else if (!event.currentTarget.matches(':focus-within')) dismiss();
  }}>
  <button type="button" aria-label={content ? label : undefined} aria-pressed={pressed} aria-describedby={uid}
    onpointerenter={event => { if (!group && event.pointerType !== 'touch') show(); }}
    onfocus={show} onblur={dismiss} onclick={event => { show(); onclick?.(event); }}>
    {#if content}{@render content()}{:else}{label}{/if}
  </button>
  <span id={uid} role="tooltip" data-reveal={group?.reveal} hidden={!open}>{text ?? label}</span>
</div>

<style>
  .ob-tooltip > button[aria-label] { display: grid; place-items: center; min-width: 46px; min-height: 46px; }
  .ob-tooltip > button[aria-pressed=true] { background: var(--ob-accent); color: var(--ob-on-accent); }
  .ob-tooltip > span[role=tooltip][data-reveal] { inset-inline-start: auto; left: 50%; translate: -50% 0; }
  .ob-tooltip > span[role=tooltip]:not([hidden])[data-reveal] { animation: none; }

  @media (prefers-reduced-motion: no-preference) and (forced-colors: none) {
    .ob-tooltip > span[role=tooltip]:not([hidden])[data-reveal=hover] {
      animation: hint-in var(--ob-menu) var(--ob-ease);
    }
    .ob-tooltip > span[role=tooltip]:not([hidden])[data-reveal=handoff] {
      animation: hint-fade 80ms var(--ob-ease);
    }
  }

  @keyframes hint-in {
    from { opacity: 0; transform: translateY(-4px); }
  }

  @keyframes hint-fade {
    from { opacity: 0; }
  }
</style>
