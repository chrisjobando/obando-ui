<script lang="ts">
  import { Button, Tooltip, TooltipGroup } from '@chrisjobando/obando-ui/svelte';

  let bookmarked = $state(false);
  let read = $state(false);
</script>

<div class="ob-stack">
  <span role="status">Treasure Island · {read ? 'Read' : 'Unread'}{bookmarked ? ' · Bookmarked' : ''}</span>
  <div class="ob-cluster" role="group" aria-label="Book tools">
    <TooltipGroup>
      <Tooltip text={bookmarked ? 'Remove bookmark' : 'Save your place'}>
        {#snippet trigger(describe)}
          <Button {@attach describe} variant="secondary" aria-pressed={bookmarked}
            onclick={() => bookmarked = !bookmarked}>Bookmark</Button>
        {/snippet}
      </Tooltip>
      <Tooltip text={read ? 'Mark unread' : 'Finish this book'}>
        {#snippet trigger(describe)}
          <Button {@attach describe} variant="secondary" aria-pressed={read}
            onclick={() => read = !read}>Mark as read</Button>
        {/snippet}
      </Tooltip>
    </TooltipGroup>
  </div>
</div>
