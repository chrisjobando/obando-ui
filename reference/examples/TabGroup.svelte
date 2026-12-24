<script lang="ts">
  import { TabGroup } from '@chrisjobando/obando-ui/svelte';

  let value = $state('overview');
  const tabs = [
    { value: 'overview', label: 'Overview', content: overview },
    { value: 'files', label: 'Files', disabled: true, content: files },
    { value: 'activity', label: 'Activity', content: activity },
    { value: 'members', label: 'Members', content: members }
  ];
</script>

{#snippet overview()}
  <p>The new homepage launches on Friday.</p>
{/snippet}

{#snippet files()}
  <p>No files have been uploaded yet.</p>
{/snippet}

{#snippet activity()}
  <p>Maya approved the homepage copy.</p>
{/snippet}

{#snippet members()}
  <p>Maya and Leo can edit this project.</p>
{/snippet}

<div class="ob-stack">
  <TabGroup label="Project sections" {tabs} bind:value />
</div>
