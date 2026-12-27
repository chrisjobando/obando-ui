<script lang="ts">
  import { Accordion, Button, Checkbox, Link, Meter, RadioGroup, Select, Slider, Switch, Textarea, TextField } from '@chrisjobando/obando-ui/svelte';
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
  const colors = [
    ['Canvas', '--ob-bg'], ['Surface', '--ob-surface'],
    ['Text', '--ob-text'], ['Muted text', '--ob-muted'],
    ['Border', '--ob-line'], ['Accent fill', '--ob-accent'],
    ['On accent', '--ob-on-accent'], ['Focus', '--ob-focus'],
    ['Success', '--ob-success'], ['Danger', '--ob-danger']
  ] as const;
  const spacing = [
    ['--ob-space-1', '4px'], ['--ob-space-2', '8px'], ['--ob-space-3', '12px'],
    ['--ob-space-4', '16px'], ['--ob-space-5', '20px'], ['--ob-space-6', '24px'],
    ['--ob-space-8', '32px']
  ] as const;
</script>

<h1 id="Foundations" tabindex="-1">Foundations</h1>
<p class="description">Explore color, type, spacing and depth from <code>style.css</code>. Toggle Dark mode to compare the same tokens in both themes.</p>
<section class="foundation-section ob-stack" aria-labelledby="foundation-colors">
  <h2 id="foundation-colors" tabindex="-1">Semantic color</h2>
  <p>Choose a role, not a fixed color. Pair <code>--ob-accent</code> with <code>--ob-on-accent</code>; use <code>--ob-focus</code> for focus rings.</p>
  <dl class="color-specimens">
    {#each colors as [label, token] (token)}
      <div>
        <dt><span class="color-chip" style:background="var({token})" aria-hidden="true"></span>{label}</dt>
        <dd><code>{token}</code></dd>
      </div>
    {/each}
  </dl>
</section>
<div class="foundation-grid foundation-reference">
  <section class="ob-stack" aria-labelledby="foundation-type">
    <h2 id="foundation-type" tabindex="-1">Typography</h2>
    <div class="type-specimen">
      <p class="specimen-title">A place for good ideas.</p>
      <p><code>--ob-heading</code> · Outfit</p>
    </div>
    <div class="type-specimen">
      <p class="specimen-body">Keep the next step clear. Body text, labels and controls use IBM Plex Sans.</p>
      <p><code>--ob-body</code> · IBM Plex Sans</p>
    </div>
    <p class="specimen-muted">Supporting text uses <code>--ob-muted</code>. Fonts include Latin coverage and system fallbacks.</p>
  </section>
  <section class="ob-stack" aria-labelledby="foundation-spacing">
    <h2 id="foundation-spacing" tabindex="-1">Spacing</h2>
    <dl class="spacing-specimens">
      {#each spacing as [token, size] (token)}
        <div>
          <dt><code>{token}</code></dt>
          <dd><span class="spacing-bar" style:width="var({token})" aria-hidden="true"></span>{size}</dd>
        </div>
      {/each}
    </dl>
    <p><code>--ob-gap</code> is 12px between rows; <code>--ob-section</code> is 24px between sections. <code>ob-stack</code> and <code>ob-cluster</code> use the gap token. Controls are at least 44px tall.</p>
  </section>
</div>
<section class="foundation-section ob-stack" aria-labelledby="foundation-surfaces">
  <h2 id="foundation-surfaces" tabindex="-1">Surfaces &amp; depth</h2>
  <p>Use a surface to group related content, not to enclose every label. Both specimens use the same <code>ob-surface</code> styling.</p>
  <div class="foundation-grid surface-specimens">
    <section class="ob-surface ob-stack">
      <h3>Surface</h3>
      <p><code>--ob-surface</code> fill and <code>--ob-surface-line</code> border from <code>style.css</code>.</p>
    </section>
    <div data-ob-motion="off">
      <section class="ob-surface ob-stack">
        <h3>Same surface, Momentum off</h3>
        <p>A muted 1px <code>--ob-layer-edge</code> stays visible. Pressed controls keep <code>--ob-recess</code>; only movement changes.</p>
      </section>
    </div>
  </div>
</section>
<section class="foundation-section ob-stack" aria-labelledby="foundation-form">
  <h2 id="foundation-form" tabindex="-1">Foundations in use</h2>
  <p>Try a complete form. Tab shows the focus ring; arrows change a selection and Space toggles a choice. Reduced motion removes movement but keeps focus and selection visible.</p>
  <form class="foundation-grid" use:refinedHybrid
    onsubmit={(e) => { e.preventDefault(); result = 'Valid input. Nothing was sent.'; }}
    oninput={() => result = ''}>
  <section class="ob-surface ob-stack">
    <h3>Fields &amp; actions</h3>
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
    <h3>Selection controls</h3>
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
</section>
<div class="foundation-grid" use:refinedHybrid>
  <section class="ob-surface ob-stack">
    <h2 id="foundation-feedback" tabindex="-1">Feedback</h2>
    <p>Use a status for progress or results. Reserve alerts for errors that need attention.</p>
    <Link href="#FeedbackCaption" standalone>Try a button with a progress caption →</Link>
    <Link href="#Notice" standalone>Try all five notice states →</Link>
  </section>
  <section class="ob-surface ob-stack">
    <h2 id="foundation-disabled" tabindex="-1">Unavailable options</h2>
    <Checkbox label="Managed by your team" checked disabled />
    <Switch label="Offline sync" disabled />
    <RadioGroup name="access" label="Access" value="Read" disabled
      options={[{ label: 'Read', value: 'Read' }, { label: 'Edit', value: 'Edit' }]} />
  </section>
</div>
<div class="foundation-grid">
  <section class="ob-surface ob-stack">
    <h2 id="foundation-motion" tabindex="-1">Motion timing</h2>
    <p>Momentum is on by default. Add <code>data-ob-motion="off"</code> to <code>&lt;html&gt;</code> for the whole app or to a container for just that region. Reduced motion and forced colors always take priority.</p>
    <dl class="tokens">
      <dt><code>--ob-press</code></dt><dd>100ms</dd>
      <dt><code>--ob-select</code></dt><dd>160ms</dd>
      <dt><code>--ob-menu</code></dt><dd>160ms</dd>
      <dt><code>--ob-drawer</code></dt><dd>220ms</dd>
      <dt><code>--ob-tab-time</code></dt><dd>160ms</dd>
      <dt><code>--ob-meter-time</code></dt><dd>220ms</dd>
    </dl>
    <p>For <Link href="#Select">Select</Link>, optionally import <code>selectionMotion</code> from <code>@chrisjobando/obando-ui/refined</code>.
      Add <code>{'{@attach selectionMotion}'}</code> to animate supported native dropdowns. Other pickers stay native.
      Svelte runs the returned cleanup function on removal.</p>
  </section>
  <section class="ob-surface ob-stack">
    <h2 id="foundation-depth" tabindex="-1">Depth &amp; blur</h2>
    <dl class="tokens">
      <dt><code>--ob-press-depth</code></dt><dd>2px</dd>
      <dt><code>--ob-choice-depth</code></dt><dd>1px</dd>
      <dt><code>--ob-menu-travel</code></dt><dd>3px</dd>
      <dt><code>--ob-backdrop-blur</code></dt><dd>2px</dd>
    </dl>
    <p>For the optional preview grid, add <code>ob-honeycomb</code> to a wrapper with <code>use:refinedHybrid</code>. Do not combine it with <code>use:parallax</code>. Momentum off keeps the grid still.</p>
  </section>
</div>
<section class="foundation-grid ob-surface">
  <div>
    <h2 id="foundation-meter" tabindex="-1">Animated meter</h2>
    <p>Keep the same <code>.ob-meter-fill</code> element and update <code>--ob-meter-value</code> from 0 to 1.
      With reduced motion, the fill updates immediately.</p>
  </div>
  <div class="meter-demo">
    <Slider id="meter-value" label="Meter value" bind:value />
    <Meter label="Fill level" {value} unit="%" />
  </div>
</section>
{#snippet licenseText()}
  <pre>{licenses}</pre>
{/snippet}
<div class="licenses">
  <Accordion items={[{ id: 'font-licenses', label: 'Font licenses', content: licenseText }]} />
</div>
