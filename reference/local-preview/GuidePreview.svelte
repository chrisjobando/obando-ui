<script lang="ts">
  import { PreviewShell } from '@chrisjobando/obando-ui/preview';
  import { version } from '../../package.json';
</script>

<PreviewShell>
  {#snippet tools()}
    <span>Obando UI guide · v{version}</span>
    <a href="/guide.html" target="_blank" rel="noreferrer">Open standalone guide</a>
  {/snippet}
  <iframe title="Obando UI guide" src="/guide.html"></iframe>
</PreviewShell>

<style>
  :global(body) { margin: 0; }
  a {
    margin-inline-start: auto;
    padding-block: var(--ob-space-2);
    color: var(--ob-focus);
    text-underline-offset: 3px;
    font: 500 1rem/1.5 var(--ob-body);
  }
  a:focus-visible { outline: 2px solid var(--ob-focus); outline-offset: 2px; }
  span { font: 500 1rem/1.5 var(--ob-body); }
</style>
