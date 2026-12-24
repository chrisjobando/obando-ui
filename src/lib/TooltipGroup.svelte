<script module lang="ts">
  import { createContext } from 'svelte';

  type Reveal = 'hover' | 'handoff' | 'instant';
  type Group = {
    readonly visible: string | undefined;
    readonly reveal: Reveal;
    enter: (id: string) => void;
    leave: (id: string) => void;
    show: (id: string) => void;
    dismiss: (id: string) => void;
  };
  const [getGroup, setGroup, hasGroup] = createContext<Group>();

  export function getTooltipGroup() {
    return hasGroup() ? getGroup() : undefined;
  }
</script>

<script lang="ts">
  import { onDestroy, type Snippet } from 'svelte';

  type Props = {
    children: Snippet;
    delay?: number;
    warmWindow?: number;
    warmDelay?: number;
  };
  let { children, delay = 500, warmWindow = 350, warmDelay = 0 }: Props = $props();
  let visible = $state<string>();
  let reveal = $state<Reveal>('instant');
  let pending: string | undefined;
  let timer: number | undefined;
  let warmUntil = 0;

  function reset() {
    clearTimeout(timer);
    pending = undefined;
    visible = undefined;
    warmUntil = 0;
  }

  function show(id: string, kind: Reveal = 'instant') {
    reset();
    reveal = kind;
    visible = id;
  }

  function enter(id: string) {
    clearTimeout(timer);
    visible = undefined;
    const warm = performance.now() < warmUntil;
    const wait = warm ? warmDelay : delay;
    if (wait <= 0) return show(id, warm ? 'handoff' : 'hover');
    pending = id;
    timer = window.setTimeout(() => show(id, 'hover'), wait);
  }

  function leave(id: string) {
    // Crossing a pending tool must not restart or consume the warm window.
    if (pending === id) {
      clearTimeout(timer);
      pending = undefined;
    }
    if (visible === id) {
      if (reveal !== 'instant') warmUntil = performance.now() + warmWindow;
      visible = undefined;
    }
  }

  setGroup({
    get visible() { return visible; },
    get reveal() { return reveal; },
    enter, leave, show,
    dismiss(id) {
      if (pending === id || visible === id) reset();
    }
  });
  onDestroy(reset);
</script>

<svelte:window onkeydowncapture={event => { if (event.key === 'Escape') reset(); }}
  onblur={reset} onpointerdowncapture={reset} onpointercancelcapture={reset}
  onfocuscapture={reset} onclickcapture={reset} />

{@render children()}
