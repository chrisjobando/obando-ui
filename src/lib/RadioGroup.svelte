<script lang="ts">
  import type { HTMLFieldsetAttributes } from 'svelte/elements';
  import { radioMotion } from './momentum.js';

  type Props = Omit<HTMLFieldsetAttributes, 'children' | 'name'> & {
    label: string;
    name: string;
    options: readonly { value: string; label: string; disabled?: boolean }[];
    value?: string;
    required?: boolean;
    error?: string;
  };
  const uid = $props.id();
  let { label, name, options, value = $bindable(), required, error, form,
    class: classes, ...attrs }: Props = $props();
</script>

<fieldset {...attrs} {form} class={['ob-radios', classes]} data-invalid={!!error}>
  <legend>{label}</legend>
  <div class="ob-cluster" use:radioMotion={value}>
    {#each options as option (option.value)}
      <label class="ob-choice">
        <input type="radio" {name} {form} {required} disabled={option.disabled}
          value={option.value} bind:group={value}
          aria-describedby={error ? uid : undefined} />
        <span>{option.label}</span>
      </label>
    {/each}
  </div>
  {#if error}<small id={uid} class="ob-error" role="alert">{error}</small>{/if}
</fieldset>
