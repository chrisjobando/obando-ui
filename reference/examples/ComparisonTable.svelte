<script lang="ts">
  import { Button, ComparisonTable, RadioGroup, Switch } from '@chrisjobando/obando-ui/svelte';

  const uid = $props.id();
  const cards = [
    { id: 'personal', name: 'Personal', loans: 12, holds: 4, days: 21 },
    { id: 'family', name: 'Family', loans: 30, holds: 10, days: 21 },
    { id: 'student', name: 'Student', loans: 20, holds: 6, days: 21 },
    { id: 'teacher', name: 'Teacher', loans: 40, holds: 12, days: 21 },
    { id: 'visitor', name: 'Visitor', loans: 3, holds: 1, days: 21 },
    { id: 'research', name: 'Research', loans: 25, holds: 8, days: 21 },
    { id: 'staff', name: 'Staff', loans: 50, holds: 15, days: 21 }
  ];
  type Card = typeof cards[number];
  const fields = [
    { label: 'Loans', value: (card: Card) => card.loans },
    { label: 'Holds', value: (card: Card) => card.holds },
    { label: 'Loan period', value: (card: Card) => `${card.days} days` }
  ];
  let items = $state.raw(cards);
  let layout = $state('columns');
  let differences = $state(false);
</script>

<div class="comparison-demo ob-layout ob-stack">
  <div class="settings ob-cluster" role="group" aria-label="Comparison settings">
    <RadioGroup name="{uid}-layout" label="Compare cards in" segmented bind:value={layout}
      options={[{ value: 'columns', label: 'Columns' }, { value: 'rows', label: 'Rows' }]} />
    <div class="actions ob-cluster">
      <Switch label="Differences only" disabled={items.length < 2}
        bind:checked={() => differences && items.length > 1, checked => differences = checked} />
      <Button variant="secondary" disabled={items.length === cards.length} onclick={() => items = cards}>
        Restore cards
      </Button>
    </div>
  </div>

  <ComparisonTable label="Borrowing limits" {items} itemLabel={card => card.name} itemHeading="Card" {fields}
    orientation={layout === 'rows' ? 'rows' : 'columns'} differencesOnly={differences}
    onremove={card => items = items.filter(item => item.id !== card.id)} />
</div>

<style>
  .comparison-demo { width: 100%; grid-template-columns: minmax(0, 1fr); gap: var(--ob-section); }
  .settings, .actions { min-width: 0; column-gap: clamp(var(--ob-gap), 4cqi, var(--ob-section)); }
  .settings { align-items: flex-end; }
  .settings :global(.ob-segments) { display: grid; margin-block-start: var(--ob-space-2); }
  /* Match the 44px touch targets plus the segment rail, excluding the legend. */
  .settings :global(.ob-segments), .actions { min-height: 50px; }
</style>
