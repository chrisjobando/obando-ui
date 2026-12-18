<script lang="ts">
  import type { HTMLSelectAttributes } from 'svelte/elements';

  type Props = Omit<HTMLSelectAttributes, 'value' | 'multiple' | 'children' | 'size'> & {
    label: string;
    value?: string;
    options: readonly { value: string; label: string; disabled?: boolean }[];
  };
  const uid = $props.id();
  let { label, value = $bindable(), options, id = uid, class: classes, ...attrs }: Props = $props();
</script>

<div class="ob-field">
  <label for={id}>{label}</label>
  <select {...attrs} {id} class={['ob-control', classes]} bind:value>
    {#each options as option (option.value)}
      <option value={option.value} disabled={option.disabled}>{option.label}</option>
    {/each}
  </select>
</div>
