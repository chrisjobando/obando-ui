<script lang="ts">
  import { on } from 'svelte/events';
  import { PreviewShell } from '@chrisjobando/obando-ui/preview';
  import { version } from '../../package.json';

  const guidePath = '/guide.html';
  const initialSrc = guidePath + location.hash;
  let hash = $state(location.hash);

  function bridge(frame: HTMLIFrameElement) {
    function followAddress() {
      hash = location.hash;
      const guide = frame.contentDocument?.location;
      if (guide?.pathname !== guidePath || guide.hash === hash) return;
      // The outer jump already owns this entry. Even an empty fragment must
      // stay a same-document navigation so the guide gets a native hashchange.
      guide.replace(guidePath + guide.search + (hash || '#'));
    }

    const stopGuide = on(frame, 'ob-guide-hashchange', () => {
      const next = frame.contentDocument?.location.hash;
      // Don't overwrite an address edit while its hashchange is pending.
      if (next === undefined || (location.hash !== hash && location.hash !== next)) return;
      hash = next;
      if (location.hash !== next) history.replaceState(history.state, '', next || location.pathname + location.search);
    });
    const stopAddress = on(window, 'hashchange', followAddress);
    const stopLoad = on(frame, 'load', followAddress);
    return () => { stopGuide(); stopAddress(); stopLoad(); };
  }
</script>

<PreviewShell>
  {#snippet tools()}
    <span>Obando UI guide · v{version}</span>
    <a href={guidePath + hash} target="_blank" rel="noreferrer">Open standalone guide</a>
  {/snippet}
  <iframe title="Obando UI guide" src={initialSrc} data-ob-guide-preview {@attach bridge}></iframe>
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
