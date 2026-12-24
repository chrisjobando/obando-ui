<script lang="ts">
  import { Preview, type PreviewMode } from '@chrisjobando/obando-ui/svelte';

  let mode = $state<PreviewMode>('desktop');
  const sizes = {
    mobile: { width: 390, height: 844 },
    tablet: { width: 768, height: 1024 },
    desktop: { width: 1280, height: 800 }
  };
</script>

<Preview bind:mode {...sizes[mode]} />
