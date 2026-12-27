<script module lang="ts">
  import type { Snippet } from 'svelte';

  export type RadioOption = {
    value: string;
    label: string;
    disabled?: boolean;
    /** Noninteractive, ID-free markup without actions. Segments render it twice; label names the radio. */
    content?: Snippet;
  };
</script>

<script lang="ts">
  import type { HTMLFieldsetAttributes } from 'svelte/elements';
  import { choiceDrag } from './internal/choice-drag.js';
  import { radioMotion, segmentMotion } from './momentum.js';

  type Option = RadioOption;
  type Props = Omit<HTMLFieldsetAttributes, 'children' | 'name'> & {
    label: string;
    name: string;
    options: readonly Option[];
    segmented?: boolean;
    value?: string;
    required?: boolean;
    error?: string;
  };
  const uid = $props.id();
  let { label, name, options, segmented = false, value = $bindable(), required, error, form,
    class: classes, ...attrs }: Props = $props();
  const index = $derived(options.findIndex(option => option.value === value));
</script>

{#snippet face(option: Option)}
  <span>{#if option.content}{@render option.content()}{:else}{option.label}{/if}</span>
{/snippet}

{#snippet choices()}
  {#each options as option (option.value)}
    <label class={segmented ? undefined : 'ob-choice'} title={option.content ? option.label : undefined}>
      <input type="radio" {name} {form} {required} disabled={option.disabled}
        value={option.value} bind:group={value}
        aria-label={option.content ? option.label : undefined}
        aria-describedby={error ? uid : undefined} />
      {@render face(option)}
    </label>
  {/each}
{/snippet}

<fieldset {...attrs} {form} class={['ob-radios', classes]} data-invalid={!!error}>
  <legend>{label}</legend>
  {#if segmented}
    <div class="ob-segments" style:--ob-segments={options.length} style:--ob-selected={index}
      use:segmentMotion={index} data-empty={index < 0} {@attach choiceDrag}>
      {@render choices()}
      <span class="ob-segment-ink" aria-hidden="true">
        {#each options as option (option.value)}
          {@render face(option)}
        {/each}
      </span>
    </div>
  {:else}
    <div class="ob-cluster" use:radioMotion={value}>
      {@render choices()}
    </div>
  {/if}
  {#if error}<small id={uid} class="ob-error" role="alert">{error}</small>{/if}
</fieldset>
