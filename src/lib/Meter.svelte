<script lang="ts">
  type Props = {
    label: string;
    value: number;
    min?: number;
    max?: number;
    unit?: string;
  };
  const uid = $props.id();
  let { label, value, min = 0, max = 100, unit = '' }: Props = $props();
  const upper = $derived(Math.max(min, max));
  const reading = $derived(Math.min(upper, Math.max(min, value)));
  const fill = $derived(upper > min ? (reading - min) / (upper - min) : 0);
</script>

<div class="ob-meter">
  <div class="ob-meter-heading">
    <span id={uid}>{label}</span>
    <span aria-hidden="true">{reading}{unit}</span>
  </div>
  <div class="ob-meter-track" role="meter" aria-labelledby={uid}
    aria-valuemin={min} aria-valuemax={upper} aria-valuenow={reading}
    aria-valuetext={unit ? `${reading}${unit}` : undefined}>
    <span class="ob-meter-fill" style:--ob-meter-value={fill}></span>
  </div>
</div>
