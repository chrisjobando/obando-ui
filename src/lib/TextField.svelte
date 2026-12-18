<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';

  type Props = Omit<HTMLInputAttributes, 'type' | 'value' | 'children'> & {
    type?: 'text' | 'search' | 'email' | 'url' | 'tel' | 'password';
    label: string;
    value?: string;
    hint?: string;
    error?: string;
  };
  const uid = $props.id();
  let { label, type = 'text', id = uid, value = $bindable(''), hint, error,
    'aria-describedby': describedBy, class: classes, ...attrs }: Props = $props();
</script>

<div class="ob-field">
  <label for={id}>{label}</label>
  <input {...attrs} {id} {type} class={['ob-control', classes]} bind:value
    aria-invalid={error ? true : attrs['aria-invalid']}
    aria-describedby={[describedBy, (error || hint) && `${id}-help`].filter(Boolean).join(' ') || undefined} />
  {#if error || hint}
    <small id="{id}-help" class:ob-error={!!error} role={error ? 'alert' : undefined}>{error || hint}</small>
  {/if}
</div>
