<script module lang="ts">
  export type SelectOption = { value: string; label: string; disabled?: boolean };
  export type SelectOptionGroup = { label: string; options: readonly SelectOption[]; disabled?: boolean };
</script>

<script lang="ts">
  import { flushSync } from 'svelte';
  import type { HTMLSelectAttributes } from 'svelte/elements';
  import { on } from 'svelte/events';

  type Option = SelectOption;
  type OptionGroup = SelectOptionGroup;
  type Props = Omit<HTMLSelectAttributes, 'value' | 'multiple' | 'children' | 'size'> & {
    label: string;
    value?: string;
    options: readonly (Option | OptionGroup)[];
  };
  const uid = $props.id();
  let { label, value = $bindable(), options, id = uid, class: classes, onchange, ...attrs }: Props = $props();

  function forwardChange(select: HTMLSelectElement) {
    return on(select, 'change', event => {
      // A focused select ignores updates in the binding's batch. Allow a new
      // batch for the caller's reset or rollback, including future option changes.
      flushSync();
      onchange?.call(select, event);
    });
  }
</script>

{#snippet choice(option: Option)}
  <option value={option.value} disabled={option.disabled}>{option.label}</option>
{/snippet}

<div class="ob-field">
  <label for={id}>{label}</label>
  <select {...attrs} {id} class={['ob-control', classes]} bind:value {@attach onchange && forwardChange}>
    {#each options as item ('options' in item ? item : item.value)}
      {#if 'options' in item}
        <optgroup label={item.label} disabled={item.disabled}>
          {#each item.options as option (option.value)}
            {@render choice(option)}
          {/each}
        </optgroup>
      {:else}
        {@render choice(item)}
      {/if}
    {/each}
  </select>
</div>
