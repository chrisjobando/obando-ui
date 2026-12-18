<script lang="ts">
  import type { HTMLTextareaAttributes } from 'svelte/elements';

  type Props = Omit<HTMLTextareaAttributes, 'value' | 'children'> & {
    label: string;
    value?: string;
    hint?: string;
    error?: string;
  };
  const uid = $props.id();
  let { label, id = uid, value = $bindable(''), rows = 4, hint, error,
    'aria-describedby': describedBy, class: classes, ...attrs }: Props = $props();
</script>

<div class="ob-field">
  <label for={id}>{label}</label>
  <textarea {...attrs} {id} {rows} class={['ob-control', classes]} bind:value
    aria-invalid={error ? true : attrs['aria-invalid']}
    aria-describedby={[describedBy, (error || hint) && `${id}-help`].filter(Boolean).join(' ') || undefined}></textarea>
  {#if error || hint}
    <small id="{id}-help" class:ob-error={!!error} role={error ? 'alert' : undefined}>{error || hint}</small>
  {/if}
</div>
