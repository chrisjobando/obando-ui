<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';
  import { rangeMotion } from './momentum.js';

  type Props = Omit<HTMLInputAttributes, 'type' | 'value' | 'children'> & {
    label: string;
    value?: number;
    unit?: string;
  };
  const uid = $props.id();
  let { label, id = uid, value = $bindable(0), min = 0, max = 100, unit = '',
    class: classes, ...attrs }: Props = $props();
  const lower = $derived(Number(min ?? 0));
  const upper = $derived(Number(max ?? 100));
  const reading = $derived(Math.max(lower, Math.min(value, upper)));
  const fill = $derived(upper > lower ? (reading - lower) / (upper - lower) * 100 : 0);
</script>

<div class="ob-slider" use:rangeMotion={fill}>
  <div class="ob-slider-heading">
    <label for={id}>{label}</label>
    <output for={id} aria-hidden="true">{reading}{unit}</output>
  </div>
  <input {...attrs} {id} type="range" {min} {max} class={['ob-slider-input', classes]} bind:value
    aria-valuetext={attrs['aria-valuetext'] ?? (unit ? `${reading}${unit}` : undefined)}
    style:--ob-slider-fill="{fill}%" />
</div>
