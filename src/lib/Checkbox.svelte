<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLInputAttributes } from 'svelte/elements';
  import { choiceDrag } from './internal/choice-drag.js';
  import { switchMotion } from './momentum.js';

  type Props = Omit<HTMLInputAttributes, 'type' | 'children' | 'content' | 'checked' | 'indeterminate' | 'role'> & {
    label: string;
    /** Noninteractive, ID-free markup. The required label remains the accessible name. */
    content?: Snippet;
    checked?: boolean;
    indeterminate?: boolean;
    role?: 'switch';
  };
  let { label, content, checked = $bindable(false), indeterminate = $bindable(false), ...attrs }: Props = $props();
</script>

<label class="ob-choice">
  <input {...attrs} type="checkbox" bind:checked bind:indeterminate
    aria-label={content ? label : attrs['aria-label']}
    aria-labelledby={content ? undefined : attrs['aria-labelledby']}
    {@attach attrs.role === 'switch' && choiceDrag}
    use:switchMotion={attrs.role === 'switch' ? checked : undefined} />
  <span>{#if content}{@render content()}{:else}{label}{/if}</span>
</label>
