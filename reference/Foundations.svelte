<script lang="ts">
  import { Button, Checkbox, RadioGroup, Switch, Textarea, TextField } from '@chrisjobando/obando-ui/svelte';
  import licenses from '../FONT-LICENSES.txt?raw';

  let category = $state('Design');
  let favorite = $state(false);
  let live = $state(true);
  let name = $state('');
  let summary = $state('');
  let result = $state('');
  const options = ['Design', 'Engineering'].map(label => ({ label, value: label }));
</script>

<h1>Foundations</h1>
<p class="description">The shared styles behind all 12 components. Try the combined form or switch themes to compare the two palettes.</p>
<div class="foundation-grid">
  <section class="ob-surface ob-stack">
    <h2>Type &amp; color</h2>
    <strong class="specimen-title">Outfit</strong>
    <p>IBM Plex Sans for body text, labels and controls.</p>
    <div class="swatch">Lavender #C6ADF7 · Violet #BCA3FF</div>
    <p>Use <code>--ob-accent</code> with <code>--ob-on-accent</code> for fills and text. Use <code>--ob-focus</code> for focus rings.</p>
  </section>
  <section class="ob-surface ob-stack">
    <h2>Spacing &amp; motion</h2>
    <p>Leave 12px between rows and 24px between sections. Controls are at least 44px tall.</p>
    <p>Use a 2px offset shadow on hover, a 5px inset on press and a 3px inset with a checkmark for selection.</p>
    <p>Press 100ms · Select 140ms · Menu 160ms · Drawer 220ms. Reduced motion makes transitions immediate.</p>
  </section>
</div>
<form class="foundation-grid" onsubmit={(e) => { e.preventDefault(); result = 'Valid input. Nothing was sent.'; }}
  oninput={() => result = ''}>
  <section class="ob-surface ob-stack">
    <h2>Fields &amp; actions</h2>
    <TextField label="Name" required maxlength={60} bind:value={name} />
    <Textarea label="Summary" rows={3} maxlength={320} hint="Optional, up to 320 characters." bind:value={summary} />
    <div class="ob-cluster">
      <Button type="submit">Try submit</Button>
      <Button variant="secondary" onclick={() => {
        name = summary = result = ''; category = 'Design'; favorite = false; live = true;
      }}>Clear</Button>
    </div>
    <span role="status">{result}</span>
  </section>
  <section class="ob-surface ob-stack">
    <h2>Selection controls</h2>
    <RadioGroup name="category" label="Entry category" {options} bind:value={category} />
    <Checkbox label="Mark as favorite" bind:checked={favorite} />
    <Switch label="Show live preview" bind:checked={live} />
    {#if live}
      <div class="swatch">
        <strong>{name.trim() || 'Untitled entry'}</strong>
        <p>{category}{favorite ? ' · Favorite' : ''}</p>
        <p class="summary">{summary}</p>
      </div>
    {/if}
  </section>
</form>
<div class="foundation-grid">
  <section class="ob-surface ob-stack">
    <h2>Feedback</h2>
    <p>Use a status for progress or results. Reserve alerts for errors that need attention.</p>
    <a href="#Notice">Try all five notice states →</a>
  </section>
  <section class="ob-surface ob-stack">
    <h2>Unavailable options</h2>
    <Checkbox label="Managed by your team" checked disabled />
    <Switch label="Offline sync" disabled />
    <RadioGroup name="access" label="Access" value="Read" disabled
      options={[{ label: 'Read', value: 'Read' }, { label: 'Edit', value: 'Edit' }]} />
  </section>
</div>
<details class="licenses">
  <summary>Font licenses</summary>
  <pre>{licenses}</pre>
</details>
