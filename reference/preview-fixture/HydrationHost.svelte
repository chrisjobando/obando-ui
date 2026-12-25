<script lang="ts">
  import { PreviewShell } from '@chrisjobando/obando-ui/preview';
  let note = $state('');
</script>

<PreviewShell>
  {#snippet tools()}
    <label>SSR note <input aria-label="SSR note" bind:value={note} /></label>
  {/snippet}
  {#snippet children()}
    <iframe data-preview-frame title="Hydrated fixture" name="fixture-app" src="./app.html"></iframe>
  {/snippet}
</PreviewShell>
