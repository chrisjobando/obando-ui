<script lang="ts">
  import type { Snippet } from 'svelte';

  type Props = {
    variant: 'morph' | 'top' | 'layered' | 'right' | 'bottom' | 'serif' | 'diagonal' | 'minimal' | 'drop' | 'push';
    label: string;
    links: readonly { href: string; label: string }[];
    current: string;
    children: Snippet;
  };
  let { variant, label, links, current, children }: Props = $props();
  const id = $props.id();
  let nav: HTMLElement;
  let toggle: HTMLButtonElement;
  let open = $state(false);

  function dismiss() {
    if (!open) return;
    open = false;
    toggle.focus({ preventScroll: true });
  }
  function outside(event: Event) {
    if (open && !event.composedPath().includes(nav)) open = false;
  }
  function escape(event: KeyboardEvent) {
    if (open && event.key === 'Escape' && !event.defaultPrevented) {
      event.preventDefault();
      dismiss();
    }
  }
</script>

<svelte:window onkeydown={escape} onpointerdown={outside} onfocusin={outside} onhashchange={dismiss} />

<div class={['frame', variant, { open }]}>
  <nav aria-label={label} bind:this={nav}>
    <button type="button" class="ob-button" data-variant={variant === 'minimal' ? 'secondary' : 'primary'}
      bind:this={toggle} aria-expanded={open}
      aria-controls={id} onclick={() => open = !open}>
      <span aria-hidden="true"></span>Menu
    </button>
    <div class="panel" {id} inert={!open}>
      <div class="links">
        {#each links as link (link.href)}
          <a href={link.href} aria-current={current === link.href ? 'page' : undefined} onclick={dismiss}>
            {link.label}
            {#if current === link.href}<span aria-hidden="true">✓</span>{/if}
          </a>
        {/each}
      </div>
    </div>
  </nav>
  <div class="page">{@render children()}</div>
</div>

<style>
  .frame {
    --edge: var(--ob-space-4);
    --bar: calc(44px + 2 * var(--edge));
    --slide: var(--ob-drawer) var(--ob-ease);
    --reveal: var(--ob-menu) var(--ob-ease);
    position: relative;
    isolation: isolate;
    overflow: clip;
    container-type: inline-size;
    background: var(--ob-bg);
    color: var(--ob-text);
    font: 1rem/1.5 var(--ob-body);
  }
  .frame * { box-sizing: border-box; }
  .page { min-height: 23rem; display: grid; background: var(--ob-surface); }
  button {
    position: absolute;
    z-index: 2;
    top: var(--edge);
    left: var(--edge);
    width: 6rem;
  }
  button span { display: grid; gap: 4px; }
  button span::before, button span::after {
    content: '';
    width: 16px;
    height: 2px;
    background: currentColor;
    transition: transform var(--reveal);
  }
  .open button span::before { transform: translateY(3px) rotate(45deg); }
  .open button span::after { transform: translateY(-3px) rotate(-45deg); }

  .panel {
    position: absolute;
    z-index: 1;
    inset: 0 auto 0 0;
    width: min(18rem, 88%);
    padding: var(--bar) var(--edge) var(--edge);
    display: grid;
    grid-template-rows: minmax(0, 1fr);
    background: var(--ob-surface);
    border-right: 1px solid var(--ob-line);
    transform: translateX(-100%);
    transition: transform var(--slide);
  }
  .links {
    display: grid;
    align-content: safe center;
    gap: var(--ob-space-1);
    overflow: auto;
    padding: var(--ob-space-2);
  }
  a {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--ob-space-2);
    min-width: 0;
    min-height: 44px;
    padding: 6px 12px;
    color: inherit;
    font-weight: 550;
    text-decoration: none;
    overflow-wrap: anywhere;
    border: 1px solid transparent;
    border-radius: 8px;
  }
  @media (hover: hover) and (pointer: fine) {
    a:hover { background: color-mix(in srgb, var(--ob-accent) 12%, var(--ob-surface)); }
  }
  a:focus-visible { outline: 3px solid var(--ob-focus); outline-offset: 2px; }
  a[aria-current] {
    border-color: var(--ob-focus);
    background: color-mix(in srgb, var(--ob-accent) 18%, var(--ob-surface));
    box-shadow: inset 3px 3px color-mix(in srgb, var(--ob-focus) 35%, var(--ob-surface));
  }
  a span { color: var(--ob-focus); font: 600 1rem var(--ob-body); }

  :is(.morph, .top, .bottom, .minimal) .panel {
    inset: var(--edge) auto auto var(--edge);
    width: min(15rem, 100% - 2 * var(--edge));
    max-height: calc(100% - 2 * var(--edge));
    padding: 50px 0 0;
    transform: none;
    border: 1px solid var(--ob-line);
    border-radius: 10px;
    clip-path: inset(1px calc(100% - 6rem + 1px) calc(100% - 43px) 1px round 8px);
    transition: clip-path var(--reveal);
  }
  :is(.top, .bottom) button { left: calc(50% - 3rem); border-radius: 24px; }
  :is(.top, .bottom) .panel {
    left: 50%;
    translate: -50% 0;
    width: min(32rem, 100% - 2 * var(--edge));
    border-radius: 24px;
    clip-path: inset(1px calc(50% - 3rem + 1px) calc(100% - 43px) round 24px);
  }
  .bottom button { top: auto; bottom: var(--edge); }
  .bottom .panel {
    top: auto;
    bottom: var(--edge);
    padding: 0 0 50px;
    clip-path: inset(calc(100% - 43px) calc(50% - 3rem + 1px) 1px round 24px);
  }
  :is(.right, .minimal, .diagonal) button { left: auto; right: var(--edge); }
  .minimal button { border-color: transparent; }
  .minimal .panel {
    inset: 0 0 auto;
    width: 100%;
    padding: calc(var(--bar) - 8px) 8px 0;
    border: 0;
    border-bottom: 1px solid var(--ob-line);
    border-radius: 0;
    clip-path: inset(0 0 0 100%);
  }
  :is(.top, .bottom, .minimal, .drop, .push) .links {
    grid-template-columns: repeat(auto-fit, minmax(min(6.5rem, 100%), 1fr));
    font-size: .9rem;
  }
  @container (min-width: 36rem) {
    .minimal .panel { padding: 8px calc(6rem + 24px) 8px 8px; }
  }
  .open:is(.morph, .top, .bottom, .minimal) .panel { clip-path: inset(0 round 0); }

  .right .panel {
    inset: 0 0 0 auto;
    border-right: 0;
    border-left: 1px solid var(--ob-line);
    transform: translateX(100%);
  }
  .layered nav::before {
    content: '';
    position: absolute;
    inset: 0 auto 0 0;
    width: min(18rem, 88%);
    background: var(--ob-accent);
    border-right: 1px solid var(--ob-line);
    box-shadow: 8px 0 var(--ob-lift);
    transform: translateX(calc(-100% - 8px));
    transition: transform var(--reveal);
  }
  .layered.open nav::before { transform: translateX(10px); }
  .serif .links { font: 1.65rem/1.25 Georgia, serif; }
  .serif a { font-weight: 400; border-radius: 0; }
  .diagonal .panel {
    width: 100%;
    border: none;
    transform: none;
    clip-path: polygon(100% 0, 100% 0, 100% 0);
    transition: clip-path var(--slide);
    background: color-mix(in srgb, var(--ob-accent) 24%, var(--ob-surface));
    font: 1.6rem/1.2 var(--ob-heading);
  }
  .diagonal.open .panel { clip-path: polygon(-100% 0, 100% 0, 100% 200%); }
  .diagonal .links { width: min(100%, 24rem); justify-self: center; }
  .open .panel { transform: none; }

  :is(.drop, .push) .panel {
    width: 100%;
    padding: 0;
    border: 0;
    background: var(--ob-bg);
    transform: none;
  }
  :is(.drop, .push) .links { padding: var(--bar) var(--edge) var(--edge); }
  .drop { --drop: min(60%, 12rem); }
  .drop .panel { z-index: -1; bottom: auto; height: var(--drop); }
  .drop .page { transform-origin: top; transition: transform var(--slide), border-radius var(--slide); }
  .drop.open .page {
    transform: translateY(var(--drop)) scale(.94);
    border-radius: 16px;
    outline: 1px solid var(--ob-line);
  }
  .push nav {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows var(--slide);
  }
  .push .panel { position: relative; min-height: 0; overflow: clip; display: block; }
  .push.open nav { grid-template-rows: 1fr; }
  .push .links { border-bottom: 1px solid var(--ob-line); }
</style>
