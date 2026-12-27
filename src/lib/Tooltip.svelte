<script lang="ts">
  import { onDestroy, type Snippet } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import type { ClassValue, HTMLButtonAttributes } from 'svelte/elements';
  import { getTooltipGroup } from './TooltipGroup.svelte';
  import { touchPress } from './interactions.js';

  type Shortcut = {
    trigger?: never;
    label: string;
    text?: string | Snippet;
    /** Noninteractive trigger markup. The label remains the accessible name. */
    content?: Snippet;
    pressed?: boolean;
    onclick?: HTMLButtonAttributes['onclick'];
  };
  type Attached = {
    /** Attach describe to one control with its own accessible name and action. */
    trigger: Snippet<[describe: Attachment<HTMLElement>]>;
    /** Short, noninteractive guidance. */
    text: string | Snippet;
    label?: never;
    content?: never;
    pressed?: never;
    onclick?: never;
  };
  type Props = (Shortcut | Attached) & { class?: ClassValue };
  let { trigger, label, text, content, pressed, onclick, class: classes }: Props = $props();
  const uid = $props.id();
  const group = getTooltipGroup();
  let standaloneOpen = $state(false);
  let open = $derived(group ? group.visible === uid : standaloneOpen);

  function describe(control: HTMLElement) {
    const attribute = 'aria-describedby';
    function linkHint(include: boolean) {
      const ids: string[] = control.getAttribute(attribute)?.match(/\S+/g) ?? [];
      if (ids.includes(uid) === include) return;
      const next = include ? [...ids, uid] : ids.filter(id => id !== uid);
      if (next.length) control.setAttribute(attribute, next.join(' '));
      else control.removeAttribute(attribute);
    }

    // The control can replace its own descriptions without remounting.
    linkHint(true);
    const observer = new MutationObserver(() => linkHint(true));
    observer.observe(control, { attributeFilter: [attribute] });
    return () => {
      observer.disconnect();
      linkHint(false);
    };
  }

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
    window.addEventListener('click', outside, options);
    window.addEventListener('focusin', outside, options);
    window.addEventListener('keydown', event => {
      if (event.key === 'Escape') dismiss();
    }, options);
    window.addEventListener('blur', dismiss, { signal: controller.signal });
    return () => controller.abort();
  }
</script>

<div class={['ob-tooltip', classes]} data-attached={trigger ? true : undefined} role="group" {@attach dismissWhileOpen}
  onfocuscapture={show} onblurcapture={dismiss} onclickcapture={show}
  onpointerenter={event => {
    if (event.pointerType === 'touch') return;
    if (group) group.enter(uid);
    else show();
  }}
  onpointerleave={event => {
    if (event.pointerType === 'touch') return;
    if (group) group.leave(uid);
    else if (!event.currentTarget.matches(':focus-within')) dismiss();
  }}>
  {#if trigger}
    {@render trigger(describe)}
  {:else}
    <button type="button" aria-label={content ? label : undefined} aria-pressed={pressed} aria-describedby={uid} {onclick}
      {@attach touchPress}>
      {#if content}{@render content()}{:else}{label}{/if}
    </button>
  {/if}
  <span id={uid} role="tooltip" data-reveal={group?.reveal} hidden={!open}>
    {#if typeof text === 'function'}{@render text()}{:else}{text ?? label}{/if}
  </span>
</div>

<style>
  .ob-tooltip > button[aria-label] { display: grid; place-items: center; min-width: 46px; min-height: 46px; }
  .ob-tooltip > button[aria-pressed=true] { background: var(--ob-accent); color: var(--ob-on-accent); }
  .ob-tooltip > span[role=tooltip][data-reveal] { inset-inline-start: auto; left: 50%; translate: -50% 0; }
  .ob-tooltip > span[role=tooltip]:not([hidden])[data-reveal] { animation: none; }

  @media (prefers-reduced-motion: no-preference) and (forced-colors: none) {
    .ob-tooltip > span[role=tooltip]:not([hidden])[data-reveal=hover] {
      animation: var(--ob-still, hint-in var(--ob-menu) var(--ob-ease));
    }
    .ob-tooltip > span[role=tooltip]:not([hidden])[data-reveal=handoff] {
      animation: var(--ob-still, hint-fade 60ms var(--ob-ease));
    }
  }

  @keyframes hint-in {
    from { opacity: 0; transform: translateY(-4px); }
  }

  @keyframes hint-fade {
    from { opacity: 0; }
  }
</style>
