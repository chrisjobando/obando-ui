<script lang="ts">
  import type { Snippet } from 'svelte';
  import Preview from '../Preview.svelte';
  import { previewViewport, type PreviewView, type PreviewViewport } from './viewport.js';
  import './preview.css';

  type Props = {
    mode?: PreviewView;
    tools?: Snippet;
    children: Snippet<[PreviewViewport]>;
  };

  let { mode = $bindable<PreviewView>('desktop'), tools, children }: Props = $props();

  let availableWidth = $state(0);
  let availableHeight = $state(0);
  let toolbarHeight = $state(0);
  const viewport = $derived(previewViewport(mode, availableWidth, availableHeight));

  function observeShell(root: HTMLDivElement) {
    const stage = root.querySelector<HTMLDivElement>(':scope > [data-preview-stage]')!;
    const measure = () => {
      availableWidth = stage.clientWidth;
      availableHeight = stage.clientHeight;
      toolbarHeight = root.clientHeight - stage.clientHeight;
    };

    // The stage also resizes when externally mounted tools wrap or disappear.
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(root);
    measure();

    return () => observer.disconnect();
  }
</script>

<div
  data-ob-preview-shell
  {@attach observeShell}
  style:--view-width={`${viewport.width}px`}
  style:--view-height={`${viewport.height}px`}
  style:--toolbar-height={`${toolbarHeight}px`}
  style:--fit={viewport.scale}
>
  <header data-preview-chrome role="none">
    <Preview bind:mode width={viewport.width} height={viewport.height} scale={viewport.scale} />
    {#if tools}
      <div data-preview-tools role="group" aria-label="Demo tools">{@render tools()}</div>
    {/if}
  </header>
  <div data-preview-stage>
    <div
      data-preview-fit
      style:width={`${viewport.width * viewport.scale}px`}
      style:height={`${viewport.height * viewport.scale}px`}
    >
      <div data-preview-viewport>
        {@render children(viewport)}
      </div>
    </div>
  </div>
</div>
