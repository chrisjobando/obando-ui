<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';
  import { switchMotion } from './momentum.js';

  type Props = Omit<HTMLInputAttributes, 'type' | 'children' | 'checked' | 'indeterminate' | 'role'> & {
    label: string;
    checked?: boolean;
    indeterminate?: boolean;
    role?: 'switch';
  };
  let { label, checked = $bindable(false), indeterminate = $bindable(false), ...attrs }: Props = $props();
</script>

<label class="ob-choice">
  <input {...attrs} type="checkbox" bind:checked bind:indeterminate
    use:switchMotion={attrs.role === 'switch' ? checked : undefined} />
  <span>{label}</span>
</label>
