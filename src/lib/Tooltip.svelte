<script lang="ts">
  let { label, text }: { label: string; text: string } = $props();
  const uid = $props.id();
  let open = $state(false);

  function show() {
    open = true;
  }

  function dismiss() {
    open = false;
  }

  function dismissWhileOpen(host: HTMLDivElement) {
    if (!open) return;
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
  onpointerleave={event => {
    if (event.pointerType !== 'touch' && !event.currentTarget.matches(':focus-within')) dismiss();
  }}>
  <button type="button" aria-describedby={uid}
    onpointerenter={event => { if (event.pointerType !== 'touch') show(); }}
    onfocus={show} onblur={dismiss} onclick={show}>
    {label}
  </button>
  <span id={uid} role="tooltip" hidden={!open}>{text}</span>
</div>
