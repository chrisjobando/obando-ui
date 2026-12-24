<script lang="ts">
  import { Tooltip, TooltipGroup } from '@chrisjobando/obando-ui/svelte';

  let bookmarked = $state(false);
  let read = $state(false);
</script>

<div class="ob-stack">
  <span role="status">Treasure Island · {read ? 'Read' : 'Unread'}{bookmarked ? ' · Bookmarked' : ''}</span>
  <div class="ob-cluster" role="group" aria-label="Book tools">
    <TooltipGroup>
      <Tooltip label="Bookmark" text={bookmarked ? 'Remove bookmark' : 'Save your place'}
        pressed={bookmarked} onclick={() => bookmarked = !bookmarked} />
      <Tooltip label="Mark as read" text={read ? 'Mark unread' : 'Finish this book'}
        pressed={read} onclick={() => read = !read} />
    </TooltipGroup>
  </div>
</div>
