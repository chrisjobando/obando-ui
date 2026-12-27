<script lang="ts">
  import { Link } from '@chrisjobando/obando-ui/svelte';

  let opened = $state('Nothing yet');

  function open(event: MouseEvent & { currentTarget: HTMLAnchorElement }) {
    // The guide stays on this page. In an app, let the link navigate.
    event.preventDefault();
    opened = event.currentTarget.textContent!;
  }
</script>

<div class="ob-stack">
  <p>
    Jane Eyre is due back Friday. You can <Link href="#renew" onclick={open}>renew it once</Link> before then,
    or <Link href="#reserve" onclick={open}>reserve the next book</Link>.
  </p>
  <Link href="#loans" standalone onclick={open}>View all loans</Link>
  <span role="status">Last opened: {opened}</span>
</div>
