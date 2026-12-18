<script lang="ts">
  import { Notice, Select } from '@chrisjobando/obando-ui/svelte';

  const messages = {
    info: 'Changes are local to this page.',
    loading: 'Loading entries…',
    empty: 'No results. Try another search.',
    success: 'Changes saved.',
    error: 'Could not save. Check your connection and try again.'
  };
  const options = Object.keys(messages).map(value => ({ label: value, value }));
  let kind = $state<keyof typeof messages>('success');
</script>

<div class="ob-stack">
  <Select label="Message state" {options} bind:value={kind} />
  <Notice {kind}>{messages[kind]}</Notice>
</div>
