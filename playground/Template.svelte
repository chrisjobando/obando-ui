<script lang="ts">
  import { Button } from '../src/lib/index.js';
  import Frame from './Frame.svelte';

  // Copy this file to Playground.local.svelte for an experiment. *.local.* files are never committed.
  const variants = [
    { id: 'current', label: 'Current', note: 'What ships today.' },
    { id: 'candidate', label: 'Candidate', note: 'The one change being compared.' }
  ];
</script>

<Frame title="Playground" question="Which version makes the task easier? Change one thing per comparison." {variants}>
  {#snippet variant(item)}
    <Button variant={item.id === 'current' ? 'secondary' : 'primary'}>Borrow</Button>
  {/snippet}
</Frame>
