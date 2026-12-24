<script lang="ts">
  import { flushSync } from 'svelte';
  import type { HTMLSelectAttributes } from 'svelte/elements';
  import { on } from 'svelte/events';

  type Props = Omit<HTMLSelectAttributes, 'value' | 'multiple' | 'children' | 'size'> & {
    label: string;
    value?: string;
    options: readonly { value: string; label: string; disabled?: boolean }[];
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

<div class="ob-field">
  <label for={id}>{label}</label>
  <select {...attrs} {id} class={['ob-control', classes]} bind:value {@attach onchange && forwardChange}>
    {#each options as option (option.value)}
      <option value={option.value} disabled={option.disabled}>{option.label}</option>
    {/each}
  </select>
</div>
