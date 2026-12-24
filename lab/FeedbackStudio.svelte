<script lang="ts">
  import { onDestroy, tick, type ComponentProps } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import ActionMenu from '../src/lib/ActionMenu.svelte';
  import Button from '../src/lib/Button.svelte';
  import Dialog from '../src/lib/Dialog.svelte';
  import FeedbackCaption from '../src/lib/FeedbackCaption.svelte';
  import Notice from '../src/lib/Notice.svelte';
  import Select from '../src/lib/Select.svelte';
  import Switch from '../src/lib/Switch.svelte';
  import TextField from '../src/lib/TextField.svelte';
  import { initialComics, type Theme } from './model';
  import { caretReveal, magneticPress, selectionMotion, trackFieldFocus } from './motion';

  let { theme }: { theme: Theme } = $props();
  const uid = $props.id();
  const list = initialComics.filter(comic => comic.unread > 0);
  const count = list.reduce((total, comic) => total + comic.unread, 0);
  const example = 'mara@example.test';
  const sendTime = 1800;
  const effects = [
    { value: 'spinner', label: 'Spinner + check' },
    { value: 'progress', label: 'Progress + check' },
    { value: 'label', label: 'Label only' }
  ] as const;
  const treatments = [
    { id: 'subtle', name: 'Subtle lift', detail: 'Fade with 3 px of travel · 160 ms' },
    { id: 'lift', name: 'Soft lift', detail: 'Fade with 6 px of travel · 220 ms' }
  ] as const;

  type Sample = {
    email: string;
    error?: string;
    preview: boolean;
    failNext: boolean;
    effect: (typeof effects)[number]['value'];
    phase: ComponentProps<typeof FeedbackCaption>['phase'];
    timer?: number;
  };

  const captions = {
    idle: 'Send list',
    sending: 'Sending…',
    sent: 'Sent',
    complete: 'Send again',
    failed: 'Retry',
    cancelled: 'Send list'
  };

  function blank(): Sample {
    return { email: '', preview: false, failNext: false, phase: 'idle', effect: 'spinner' };
  }
  const samples = $state(treatments.map(blank));
  const forms: HTMLFormElement[] = [];

  function locked(sample: Sample) {
    return sample.phase === 'sending' || sample.phase === 'sent';
  }

  function clearTimer(sample: Sample) {
    if (sample.timer === undefined) return;
    window.clearTimeout(sample.timer);
    sample.timer = undefined;
  }

  function schedule(sample: Sample, delay: number, run: () => void) {
    clearTimer(sample);
    const timer = window.setTimeout(() => {
      if (sample.timer !== timer) return;
      sample.timer = undefined;
      run();
    }, delay);
    sample.timer = timer;
  }

  function reset() {
    samples.forEach((sample, index) => {
      clearTimer(sample);
      samples[index] = blank();
    });
  }
  onDestroy(() => samples.forEach(clearTimer));

  function edit(sample: Sample, email: string) {
    clearTimer(sample);
    sample.email = email;
    sample.error = undefined;
    sample.phase = 'idle';
  }

  async function finish(sample: Sample, form: HTMLFormElement, phase: 'sent' | 'failed' | 'cancelled') {
    if (sample.phase !== 'sending') return;
    clearTimer(sample);
    sample.phase = phase;
    if (phase === 'failed') sample.failNext = false;
    if (phase === 'sent') {
      schedule(sample, 1400, () => {
        sample.phase = 'complete';
      });
    }
    // Only move focus if the control about to disappear still owns it.
    if (document.activeElement === form.querySelector('[data-cancel]')) {
      await tick();
      form.querySelector<HTMLButtonElement>('button[type="submit"]')?.focus();
    }
  }

  async function send(index?: number) {
    const targets = index === undefined ? samples.map((_, i) => i) : [index];
    if (targets.some(i => locked(samples[i]))) return;

    // Validate the entire comparison before starting either simulation.
    let invalid: HTMLInputElement | undefined;
    for (const i of targets) {
      const sample = samples[i];
      const input = forms[i].querySelector<HTMLInputElement>('input[type="email"]')!;
      if (index === undefined && !input.value) input.value = example;
      sample.email = input.value;
      sample.error = undefined;
      if (!input.validity.valid) {
        sample.error = input.validity.valueMissing ? 'Enter a reader email.' : 'Enter a valid email address.';
        invalid ??= input;
      }
    }
    if (invalid) {
      await tick();
      invalid.removeAttribute('data-pointer-focus');
      invalid.focus();
      return;
    }

    for (const i of targets) {
      const sample = samples[i];
      sample.phase = 'sending';
      schedule(sample, sendTime, () => finish(sample, forms[i], sample.failNext ? 'failed' : 'sent'));
    }
    if (index !== undefined) {
      await tick();
      forms[index]?.querySelector<HTMLButtonElement>('[data-cancel]')?.focus();
    }
  }
</script>

<main class="studio lab-studies">
  <header class="studio-toolbar">
    <div>
      <h2>Feedback studio</h2>
      <p>Choose “Try both” to fill empty fields with a sample address and compare the buttons. This local demo sends no email.</p>
      {#if prefersReducedMotion.current}<p>Reduced motion is on. Feedback appears immediately.</p>{/if}
    </div>
    <div class="studio-tools">
      <Button aria-disabled={samples.some(locked) || undefined} onclick={() => send()}>Try both</Button>
      <Button variant="secondary" onclick={reset}>Reset samples</Button>
    </div>
  </header>

  <div class="lab-study-grid">
    {#each treatments as treatment, index (treatment.id)}
      {@const sample = samples[index]}
      {@const busy = sample.phase === 'sending'}
      {@const sent = sample.phase === 'sent'}
      <section class="lab-preview studio-column feedback-sample ob-refined-motion" aria-labelledby="{uid}-{treatment.id}"
        data-treatment={treatment.id} data-theme={theme} data-direction="refined" data-surface="layered"
        data-interaction="magnetic" data-secondary="outlined"
        use:magneticPress={true} use:trackFieldFocus={true} use:caretReveal={true}>
        <header class="study-heading">
          <h3 id="{uid}-{treatment.id}">{treatment.name}</h3>
          {#if treatment.id === 'subtle'}<span class="study-baseline">Baseline</span>{/if}
          <p>{treatment.detail}</p>
        </header>
        <div class="feedback-list">
          <div>
            <p class="lab-eyebrow">COMIC DESK</p>
            <h4>Weekend reading</h4>
            <p>{list.length} series · {count} unread issues</p>
          </div>
          <ActionMenu label="List actions" actions={[
            { label: 'Preview list', run: () => sample.preview = true },
            { label: 'Use sample email', disabled: busy, run: () => edit(sample, example) },
            { label: 'Clear email', disabled: busy, run: () => edit(sample, '') }
          ]} />
        </div>
        <form class="feedback-form" style:--ob-progress-time={`${sendTime}ms`}
          {@attach form => { forms[index] = form; }}
          novalidate onsubmit={event => { event.preventDefault(); send(index); }}>
          <TextField label="Reader email" type="email" required autocomplete="off" maxlength={120}
            placeholder={example} readonly={busy} error={sample.error}
            bind:value={() => sample.email, (value: string) => edit(sample, value)} />
          <div class="feedback-settings">
            <Select label="Button feedback" options={effects} disabled={busy} bind:value={sample.effect}
              {@attach selectionMotion} />
            <Switch label="Fail next send" disabled={busy} bind:checked={sample.failNext} />
          </div>
          <div class="study-actions">
            <Button type="submit" class="feedback-submit" {busy} aria-disabled={sent || undefined}
              data-phase={sample.phase} data-effect={sample.effect}>
              <FeedbackCaption phase={sample.phase} effect={sample.effect} label={captions[sample.phase]} />
            </Button>
            {#if busy}
              <Button variant="secondary" data-cancel
                onclick={event => finish(sample, event.currentTarget.form!, 'cancelled')}>Cancel</Button>
            {/if}
          </div>
          <div class="feedback-result" aria-live="polite" aria-atomic="true">
            {#if busy}
              <Notice kind="loading">Sending the list to {sample.email}…</Notice>
            {:else if sample.phase === 'failed'}
              <Notice kind="error">Couldn’t send the list. Retry with the same address or edit it first.</Notice>
            {:else if sent || sample.phase === 'complete'}
              <Notice kind="success">Weekend reading sent to {sample.email}.</Notice>
            {:else if sample.phase === 'cancelled'}
              <Notice>Send cancelled. Your draft is ready.</Notice>
            {/if}
          </div>
        </form>
        <Dialog title="Weekend reading" bind:open={sample.preview}>
          <div class="lab-dialog-content">
            <p>{treatment.name} · {count} unread issues</p>
            <dl class="lab-review-list">
              {#each list as comic (comic.id)}
                <div><dt>{comic.title}</dt><dd>{comic.unread} unread</dd></div>
              {/each}
            </dl>
          </div>
        </Dialog>
      </section>
    {/each}
  </div>
</main>
