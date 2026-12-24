<script lang="ts">
  import { Button, Checkbox, RadioGroup, Select, Switch, Textarea, TextField } from '@chrisjobando/obando-ui/svelte';
  import { refinedHybrid, selectionMotion } from '@chrisjobando/obando-ui/refined';
  import licenses from '../FONT-LICENSES.txt?raw';

  let category = $state('Design');
  let visibility = $state('Private');
  let favorite = $state(false);
  let live = $state(true);
  let name = $state('');
  let summary = $state('');
  let result = $state('');
  let value = $state(65);
  const options = ['Design', 'Engineering'].map(label => ({ label, value: label }));
  const visibilityOptions = ['Private', 'Team'].map(label => ({ label, value: label }));
</script>

<h1>Foundations</h1>
<p class="description">Try the form and toggle Dark mode to compare the light and dark palettes. The base components need only <code>style.css</code>.</p>
<div class="foundation-grid">
  <section class="ob-surface ob-stack">
    <h2>Type &amp; color</h2>
    <strong class="specimen-title">Outfit</strong>
    <p>IBM Plex Sans for body text, labels and controls.</p>
    <div class="swatch">Base light: Lavender #C6ADF7 · Base dark: Violet #BCA3FF</div>
    <p>The preview controls use lavender in both light and dark modes. Use <code>--ob-accent</code> with <code>--ob-on-accent</code> for fills and text. Use <code>--ob-focus</code> for focus rings.</p>
  </section>
  <section class="ob-surface ob-stack">
    <h2>Spacing &amp; motion</h2>
    <p>Leave 12px between rows and 24px between sections. Controls are at least 44px tall.</p>
    <p>To match the previews, load the optional <code>refined.css</code> after <code>style.css</code>. Add <code>class="ob-refined"</code> and <code>use:refinedHybrid</code> to the controls’ wrapper.</p>
    <p>Tab shows the focus ring. Use arrows to change a selection and Space to toggle a choice. Reduced motion removes movement but keeps focus and selection visible.</p>
  </section>
</div>
<form class="foundation-grid ob-refined" use:refinedHybrid
  onsubmit={(e) => { e.preventDefault(); result = 'Valid input. Nothing was sent.'; }}
  oninput={() => result = ''}>
  <section class="ob-surface ob-stack">
    <h2>Fields &amp; actions</h2>
    <TextField label="Name" required maxlength={60} bind:value={name} />
    <Textarea label="Summary" rows={3} maxlength={320} hint="Optional, up to 320 characters." bind:value={summary} />
    <Select label="Visibility" options={visibilityOptions} bind:value={visibility} {@attach selectionMotion} />
    <div class="ob-cluster">
      <Button type="submit">Try submit</Button>
      <Button variant="secondary" onclick={() => {
        name = summary = result = ''; category = 'Design'; visibility = 'Private'; favorite = false; live = true;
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
        <p>{category}{favorite ? ' · Favorite' : ''} · {visibility}</p>
        <p class="summary">{summary}</p>
      </div>
    {/if}
  </section>
</form>
<div class="foundation-grid ob-refined" use:refinedHybrid>
  <section class="ob-surface ob-stack">
    <h2>Feedback</h2>
    <p>Use a status for progress or results. Reserve alerts for errors that need attention.</p>
    <a href="#FeedbackCaption">Try a button with a progress caption →</a>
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
<div class="foundation-grid">
  <section class="ob-surface ob-stack">
    <h2>Motion timing</h2>
    <dl class="tokens">
      <dt><code>--ob-press</code></dt><dd>100ms</dd>
      <dt><code>--ob-select</code></dt><dd>140ms</dd>
      <dt><code>--ob-menu</code></dt><dd>160ms</dd>
      <dt><code>--ob-drawer</code></dt><dd>220ms</dd>
      <dt><code>--ob-tab-time</code></dt><dd>190ms</dd>
      <dt><code>--ob-meter-time</code></dt><dd>220ms</dd>
    </dl>
    <p>For <a href="#Select">Select</a>, optionally import <code>selectionMotion</code> from <code>@chrisjobando/obando-ui/refined</code>.
      Add <code>{'{@attach selectionMotion}'}</code> to animate supported native dropdowns. Other pickers stay native.
      Svelte runs the returned cleanup function on removal.</p>
  </section>
  <section class="ob-surface ob-stack">
    <h2>Depth &amp; blur</h2>
    <dl class="tokens">
      <dt><code>--ob-press-depth</code></dt><dd>2px</dd>
      <dt><code>--ob-choice-depth</code></dt><dd>1px</dd>
      <dt><code>--ob-menu-travel</code></dt><dd>3px</dd>
      <dt><code>--ob-backdrop-blur</code></dt><dd>2px</dd>
    </dl>
    <p>For the optional preview grid, add <code>ob-honeycomb</code> to the <code>ob-refined</code> wrapper with <code>use:refinedHybrid</code>. Do not combine it with <code>use:parallax</code>.</p>
  </section>
</div>
<section class="foundation-grid ob-surface">
  <div>
    <h2>Animated meter</h2>
    <p>Keep the same <code>.ob-meter-fill</code> element and update <code>--ob-meter-value</code> from 0 to 1.
      With reduced motion, the fill updates immediately.</p>
  </div>
  <div class="meter-demo">
    <label for="meter-value">Meter value</label>
    <output for="meter-value">{value}</output>
    <input id="meter-value" type="range" min="0" max="100" bind:value />
    <div class="meter-track" aria-hidden="true">
      <span class="ob-meter-fill" style:--ob-meter-value={value / 100}></span>
    </div>
  </div>
</section>
<details class="licenses">
  <summary>Font licenses</summary>
  <pre>{licenses}</pre>
</details>
