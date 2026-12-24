# Obando UI

Standalone CSS and 13 optional, typed Svelte 5 components for forms, actions, overlays and feedback. The stylesheet includes light and dark themes, responsive layouts and two locally hosted fonts. You don't need SvelteKit, Tailwind or a theme provider.

**[Open the interactive guide](https://chrisjobando.github.io/obando-ui/)** · [Companion app: project-starter](https://github.com/chrisjobando/project-starter) · [Contributing](CONTRIBUTING.md)

[![Obando UI in dark mode: the Button example after one click, with keyboard guidance and the Svelte source.](docs/guide.png)](https://chrisjobando.github.io/obando-ui/#Button)

Try **Add one**, then **Reset**. **Copy code** gives you the same [Svelte example](reference/examples/Button.svelte) the guide runs. Open [Foundations](https://chrisjobando.github.io/obando-ui/#Foundations) to try a complete form and compare themes, or [Navigation](https://chrisjobando.github.io/obando-ui/#Navigation) to try ten menu patterns.

## Build from source

Use Node.js 24 and pnpm 10.33.1. Clone the repository or [download the source ZIP](https://github.com/chrisjobando/obando-ui/archive/refs/heads/main.zip) and open the extracted folder instead of running the first two commands.

```sh
git clone https://github.com/chrisjobando/obando-ui.git
cd obando-ui
pnpm install --frozen-lockfile
pnpm build
```

Open `guide.html` for the component reference or `style-lab.html` for the design playground. Both work offline. The library files are in `dist/`. The guide demos use the opt-in Refined Hybrid wrapper shown below each example. **Foundations** includes a combined form, motion tokens, a live meter and font licenses.

## Use Obando UI in an app

### Open C logos

Import `@chrisjobando/obando-ui/brand/glasses.svg` for the adaptive logo. It follows the embedding page's CSS `color-scheme`. For a fixed background, use one of these SVGs instead:

```js
import lightLogo from '@chrisjobando/obando-ui/brand/glasses-light.svg'; // Garnet, original blue lenses
import darkLogo from '@chrisjobando/obando-ui/brand/glasses-dark.svg';   // Gold, smoke lenses
```

Use the imported URL as the image `src`. Set `alt="Obando UI"` for the standalone mark or `alt=""` beside the visible name.

### Plain HTML

Copy `style.css`, `ibm-plex-sans.woff2` and `outfit.woff2` from `dist/` into a directory your site serves at `/obando-ui/`. Include [LICENSE](LICENSE) and [FONT-LICENSES.txt](FONT-LICENSES.txt) from the repository root alongside them. The font URLs are relative to the stylesheet.

```html
<link rel="stylesheet" href="/obando-ui/style.css">

<section class="ob-surface ob-stack">
  <h2 class="ob-title">New project</h2>
  <div class="ob-cluster">
    <button type="button" class="ob-button"><span>Create project</span></button>
    <button type="button" class="ob-button" data-variant="secondary"><span>Cancel</span></button>
  </div>
</section>
```

### Local package archive

Obando UI isn't published to npm. [Download and verify a release archive](docs/releasing.md#verify-and-install-the-archive) or run these commands in the **library** checkout after installing dependencies. Use the version from [package.json](package.json) (shown for `0.3.0`):

```sh
pnpm pack --out obando-ui-0.3.0.tgz
pnpm verify:pack obando-ui-0.3.0.tgz
```

Packing rebuilds `dist/` but doesn't include `guide.html`. If you already have the `.tgz` from [project-starter](https://github.com/chrisjobando/project-starter/tree/main/vendor), skip packing. Copy the archive into your **app's** `vendor/` directory and run this from the app root:

```sh
pnpm add ./vendor/obando-ui-0.3.0.tgz
```

Keep the archive with the app so other checkouts can install it. Import the stylesheet once in your root layout or bundler entry:

```js
import '@chrisjobando/obando-ui/style.css';
```

### Svelte 5

With Svelte `^5.57.1` and the stylesheet loaded, import components from `@chrisjobando/obando-ui/svelte`. The dialog below opens with **Edit name** and closes with **Escape** or **Close**.

```svelte
<script lang="ts">
  import { Button, TextField, Dialog } from '@chrisjobando/obando-ui/svelte';
  let open = $state(false);
  let name = $state('');
</script>

<Button onclick={() => open = true}>Edit name</Button>
<Dialog title="Edit name" bind:open>
  <TextField label="Name" name="name" bind:value={name} required />
</Dialog>
```

## Design playground

Run `pnpm lab:dev` and open `http://127.0.0.1:4187/lab.html` to explore design directions without changing the library defaults. `pnpm build` also generates `style-lab.html`, a standalone offline copy beside the component reference. To build just the playground, use `pnpm lab:build`.

The header features **Showcase**, **Feedback** and **Reference**. **More** contains **Style lab**, **Interaction studio**, **Surface studio** and **Typography**. The dropdown shows the active studio name when one of these is open. All views are available offline.

Open **Showcase** (`http://127.0.0.1:4187/lab.html#showcase` or `style-lab.html#showcase`) to use one sample app at a time with the Refined Hybrid baseline. Use the app picker to switch between MC Deck Builder, PokeDrafter, Comic Desk, Update Hub and Session settings. Each app starts fresh when selected. **Dark mode** changes the theme without resetting your work. **Full screen** hides the browser chrome where supported; press Escape to exit. **Playground** returns to the Style lab without replacing your comparison or favorites.

In **Style lab**, compare two independently styled previews of the component gallery, MC Deck Builder, PokeDrafter, Comic Desk or Update Hub. These are representative workflows with synthetic data, not connected copies of those apps. Deck edits, draft picks, comic actions and update approvals affect only the playground; they never access accounts, files, devices or application services.

Use **Dark mode** in the header to switch the whole playground, including both previews and their dialogs. Each pane has its own background, container dots, button treatment, accent, density and motion. Settings and named favorites stay in this browser; they do not update the design system or sync to the original applications. Loading a favorite also restores its theme for the whole playground. Use `pnpm test:lab` for the playground's focused browser checks.

New comparisons start with **Refined Hybrid** in A and **Subtle tactile** in B. Both use fine honeycomb at 25% scroll speed, 2% container dots, violet accents and text-only secondary actions. Previously saved comparisons are restored. Choose **Reset defaults** for the new starting pair, or **Refined Hybrid → B** to try the baseline without changing A, the scene or the theme. To keep your own palette and background, change **Interaction** only. **Secondary buttons** is under **Appearance settings**.

In Refined Hybrid, try the paired **+ / −** quantity keys in MC Deck Builder. In PokeDrafter, select a different species to see the HP, Attack and Speed meters move from the previous values. Selection does not draft a pick. On narrow screens, the current pick and actions stay within reach while you scroll the pool.

In Comic Desk, filtering keeps details and actions on a visible series. In Update Hub, each queue retains its selection, but **Review selected** only includes the current queue. In Session settings, reviewing a blank name returns focus to the field and its error.

Once you save a favorite, choose a **Saved baseline**, then **Compare from baseline**. Both panes receive that favorite's scene and styling; A starts **Fixed** and B uses **Deep parallax**. The favorite is not modified. When upgrading an older comparison, the page takes A's theme. Older favorites retain their own theme; mouse-following and static modes become **Natural**, and scroll-only becomes **Deep parallax**.

Scroll **inside** either preview, or focus its frame and use the arrow or Page Down keys. **Fixed** keeps the grid stationary. With **Deep parallax**, adjust **Grid speed** live from 0% (fixed) to 100% (natural). **Natural** scrolls the grid with the content. **Hover illumination** lights the pattern near the pointer without moving it sideways. Reduced motion matches the grid to the content and disables illumination.

Turn on **Earlier explorations** in the header to revisit older interaction styles, **Compare interactions** (Original vs Soft shadow) and the Mechanical studio column. Turning it off doesn't overwrite a selected style or prevent loading older favorites.

### Interaction studio

Choose **More → Interaction studio** or go to `http://127.0.0.1:4187/lab.html#interactions`. The **Refined Hybrid** baseline keeps Hybrid's colored button edges with a gentler pull, quiet rows and a shallow press. Compare the same controls against **Subtle tactile** and **Hybrid**. Theme and accent apply across all directions.

Try the tabs, text field, dropdown, checkbox, switch, radio buttons, slider, selectable row, pin icon and primary action. Change one column without affecting the others. Hold a button, open the dropdown, or toggle a selection and move away to compare momentary and persistent press states. **Reset controls** starts the exercise over without touching saved favorites. The studio is also available in `style-lab.html`.

Refined Hybrid uses a crisp 2px inset while pressing a raised button or menu item. Selected tabs keep the 2px inset after release. Checkboxes, switches and radio buttons use a lighter 1px inset when selected, with no blur.

Use **Tab style** to compare **Sliding segment**, **Sliding underline** and **Separate keys** across the columns without resetting your edits. Click a preset or use Left/Right, Home and End on the tabs. The panel changes immediately; only the indicator travels, and it snaps into place with reduced motion.

The sliding segment uses the full accent in both themes, with dark lettering over the moving fill. In Refined Hybrid, hover over **Preset name** to try **Caret reveal**. A caret fades in once at the end of the text and stays still. Click anywhere to place the real caret. Focus the input, open **Sound** or select **Keep notes** to see the same crisp 2px inset at the top. Keyboard focus uses a distinct 2px outline. Browsers that support customizable selects also show a rotating chevron and full-accent selected option; other browsers keep their native picker.

### Surface studio

Choose **More → Surface studio** or go to `http://127.0.0.1:4187/lab.html#surfaces`. **Layered**, a muted 1px edge, is the Refined Hybrid baseline. Compare it with **Balanced** (2px with a slight offset) and **Dimensional** (3px accent edge). Change **Accent**, toggle **Dark mode**, or drag **Container dots** between 0% and 4% to compare textures.

Open **Series** to inspect the dropdown, **Edit card** for a dialog, and **Details** for a drawer. Saving a title updates the sample card and notification in that column only. Dismiss or restore the notification to compare it against the container. **Reset samples** restores all three reading queues without changing the palette, texture, or saved Style lab favorites. Sample edits last only while this studio is open.

### Feedback, typography and reference

**Feedback** (`#feedback`) compares the **Subtle lift** baseline (3px in 160ms) with **Soft lift** (6px in 220ms). Use **List actions → Preview list** to compare menu and dialog entrances. Submit an empty address for validation or choose **Use sample email** to try sending. Cancel during loading, or enable **Fail next send** to try recovery with **Retry**. These are local simulations; nothing is sent or saved. Reduced motion removes both transitions.

Both samples start with **Spinner + check**. Use **Button feedback** to compare **Progress + check** or **Label only**. **Try both** fills blank addresses with sample data and starts the two simulations together. A successful button shows **Sent** briefly, then **Send again**. The confirmation remains visible.

**Typography** (`#typography`) keeps **Editorial** (Outfit headings and IBM Plex Sans text) as the baseline alongside **Desk view** (IBM Plex Sans throughout). Match the density and weights to isolate the typeface, or adjust one sample at a time. **Reset samples** restores both starting points.

**Reference** (`#reference`) groups the components under Actions, Forms and Feedback. In **Actions**, check **Simulate busy** to hold the bookmark button in its saving state. Uncheck it to see **Spinner + check** finish with a brief **Saved** confirmation. This does not change the bookmark.

In **Forms**, choose a **Field focus** treatment and click or tap **Series title** and **Reading note**. Compare **Gentle press** (a recessed top edge), **Accent sweep** (a line spreading from the center), **Soft tint** (a change in fill) and **Inner line** (the original). Switching treatments keeps your edits. Tab between the fields to see the keyboard focus ring.

Toggle **Notes** while **Covers** is checked to see the **Include all extras** mark transition between partial and full selection.

Opening **Read next** uses the same crisp 2px inset as **Gentle press**. Refined Hybrid dropdown samples use **Layered** (a muted 1px menu edge) and **Shift** (a 2px label transition). Dropdown and action menus use **Subtle lift** (3px in 160ms). In Reference, compare **Shift**, **Fade** and **Off** for the selected label. Browsers without customizable selects and users who prefer reduced motion get an immediate label change.

Under **Reference → Feedback**, **Subtle lift** is the dialog baseline. The dialog rises 3px using the dropdown's 160ms timing and easing. Refined Hybrid dialogs and drawers use a text-only **Close** action and dim the page with a 2px backdrop blur. Use **Dialog entrance** and **Open dialog** to compare Subtle lift with Gentle scale, Backdrop only and Original fade. These options affect only the sample dialog, not drawers or library defaults.

**Notice** shows all five Refined Hybrid states. Each uses a 2px leading edge and a 6% background tint: the accent for info, loading and empty, green for success, and red for errors. The message stays in the regular text color.

## Component contracts

| Component | Use | Interaction |
| --- | --- | --- |
| `Button` | Primary by default; use `variant="secondary"` for alternatives. Pass `type="submit"` explicitly. | Native Enter/Space activation. `busy` disables repeat clicks; provide descriptive busy text. |
| `FeedbackCaption` | Put inside a `Button` with `phase` and a visible `label`. `effect` defaults to `spinner`; `progress` and `label` are alternatives. | `sending` shows progress; `sent` shows a check unless using `label`. The application controls timing, disabled state, status announcements and recovery. |
| `TextField` | Pass a visible `label`, `name`, `bind:value`, optional `hint` and `error`. | Native text controls. Errors replace hints, set `aria-invalid` and are linked to the field. Validate again on the server for real submissions. |
| `Textarea` | Use `bind:value` for multiline text. Accepts the same `label`, `hint` and `error` as `TextField`, plus native `rows` and `maxlength`. | Enter adds a new line. The field resizes vertically. |
| `Checkbox` | For independent choices or explicit confirmation. Use `bind:checked` and optional `bind:indeterminate` for a mixed selection. | Space toggles the native checkbox. A mixed mark does not change the form value; only checked controls submit. |
| `RadioGroup` | One selection from unique `{ value, label, disabled? }` options. Give each group a distinct `name`, a `label` and `bind:value`. | Native fieldset and legend; arrow keys move within the group. `required` and `error` apply to the group. |
| `Switch` | Use a stable `label` and `bind:checked` for a setting that changes immediately. | A binary native checkbox with switch semantics. Space toggles it. The thumb moves even without color; reduced motion removes the transition. |
| `Select` | Single string `bind:value` and unique `{ value, label, disabled? }` options. | Native keyboard and touch selection. Browsers without customizable selects keep the OS popup. |
| `SelectableRow` | Controlled `selected` boolean and `onclick`. Supply text or spans, not nested buttons. | `aria-pressed`, checkmark and inset indicate selection. Focus is independent of selection. |
| `ActionMenu` | Short list of `{ label, run, disabled? }` actions with distinct labels. | Disclosure, not a select. Native buttons, Tab, arrows, Escape and outside dismissal. Avoid clipping ancestors. |
| `Dialog` | `title` and `bind:open` for focused tasks. | Native modal focus management, Close and Escape. Keep it mounted; toggling `open` controls visibility. |
| `Drawer` | Same contract for supporting information. | Opens from the right, does not animate on initial closed render. |
| `Notice` | `kind` is `info`, `loading`, `empty`, `success` or `error`. | Supply meaningful text and recovery actions outside the live region. Errors use an alert; other notices use status. |

## Foundations

- Apply `--ob-body` to body text and `--ob-heading` to headings. The bundled Outfit and IBM Plex Sans variable fonts cover Latin. Other scripts use fallbacks. See `FONT-LICENSES.txt`.
- The system theme follows the OS with `data-theme` absent. Set `data-theme="light"` or `"dark"` on `<html>` to override. Use `--ob-accent` and `--ob-on-accent` together for fills, `--ob-focus` for text and focus rings. Override semantic variables after the import, not private component selectors.
- `ob-surface` groups a section; `ob-stack` and `ob-cluster` provide 12px gaps. Use spacing, not a border around everything. `--ob-section` is 24px. Dither is decorative and can be removed with `--ob-dither: 0`.
- `ob-layout` wraps `ob-split`. Put the list first and an `ob-detail` child second. At 880px of **container width** the two sit side by side; at 600–879px they stack. Below 600px provide an `ob-drawer-trigger` and reuse the detail content in `Drawer`. Keep one selected value. See the starter route for resizing behavior.
- Motion should preserve context. Update a value on the existing element; do not replace the entire control. Reduced motion removes travel and keeps the new state visible.

### Motion tokens and meters

| CSS custom property | Default | Use |
| --- | --- | --- |
| `--ob-press`, `--ob-press-time` | 100ms, 60ms | General press feedback and the shorter button-face press |
| `--ob-select`, `--ob-shift` | 140ms, 2px | Selection feedback and label travel |
| `--ob-menu`, `--ob-menu-travel` | 160ms, 3px | Refined Hybrid menu and center dialog entrance |
| `--ob-tab-time`, `--ob-drawer` | 190ms, 220ms | Sliding tab and drawer |
| `--ob-press-depth`, `--ob-choice-depth` | 2px, 1px | Crisp pressed controls and smaller checked controls |
| `--ob-backdrop-blur` | 2px | Refined Hybrid modal backdrop |
| `--ob-meter-time` | 220ms | Change in meter fill |

`style.css` includes `.ob-meter-fill`. Give the track a height, keep the fill mounted, and change `--ob-meter-value` from 0 to 1. The number updates immediately. If another change arrives mid-transition, the fill continues from its current width. Keep a visible text equivalent and hide only the decorative track from assistive technology.

```svelte
<script lang="ts">
  let { hp }: { hp: number } = $props();
</script>

HP: {hp} / 100
<div aria-hidden="true" style="height: 4px; background: var(--ob-line)">
  <span class="ob-meter-fill" style:--ob-meter-value={hp / 100}></span>
</div>
```

For busy buttons, bind `busy` to the same state as `FeedbackCaption` and provide a meaningful label for every phase (`idle`, `sending`, `sent`, `complete`, `failed`, `cancelled`). A check indicates actual success, not just the end of a timer. For a timed progress bar set `--ob-progress-time` to the expected duration; otherwise use the spinner. See **FeedbackCaption** in `guide.html` for a full local example.

## Opt-in Refined Hybrid

Existing components keep their base appearance until you opt in. With an archive built from this checkout, import `refined.css` **after** `style.css` and put `ob-refined` on a wrapper around the components. No provider or JavaScript is needed for the styles. Keep `data-theme` on `<html>` or set it on the wrapper to preview a different theme.

```svelte
<script lang="ts">
  import '@chrisjobando/obando-ui/style.css';
  import '@chrisjobando/obando-ui/refined.css';
  import { refinedHybrid, selectionMotion } from '@chrisjobando/obando-ui/refined';
  import { Button, Select, TextField } from '@chrisjobando/obando-ui/svelte';
  let title = $state('The Last Orbit');
  let shelf = $state('next');
</script>

<div class="ob-refined ob-honeycomb" use:refinedHybrid>
  <section class="ob-surface ob-stack">
    <TextField label="Series title" bind:value={title} />
    <Select label="Shelf" bind:value={shelf} {@attach selectionMotion}
      options={[{ label: 'Up next', value: 'next' }, { label: 'Reading', value: 'reading' }]} />
    <Button variant="secondary" onclick={() => title = 'The Last Orbit'}>Reset title</Button>
  </section>
</div>
```

The violet palette keeps Outfit headings and IBM Plex Sans body text. **Layered** gives `ob-surface` cards, menus, supported select popups, notices and dialogs a thin neutral border and a muted 1px edge. The drawer edge faces left. Only cards and dialogs (including drawers) carry 2% dither. Primary actions have crisp moving faces, secondary actions stay flat and fields sit inset. Selection stays visible after release.

`ob-honeycomb` adds the optional fine grid. The `refinedHybrid` action adds scroll-only grid movement at 25% speed, gentle pointer pull, pointer-specific field focus and a single caret reveal on hover. Keyboard and invalid-field focus remain visible. Reduced motion makes the background scroll naturally and removes animated travel. For plain HTML call `const effects = refinedHybrid(wrapper)` once after mounting, then `effects.destroy()` on teardown. Do not layer the separate dot parallax on top.

The `/refined` entry also exports `magneticPress`, `trackFieldFocus` and `caretReveal` as individual actions. Use these **instead of** the combined action when you need only one behavior. Each takes a host element and an optional enabled boolean and returns `update(enabled)` and `destroy()`.

`selectionMotion` is a separate attachment on a single `Select`, not its wrapper. It shifts the outgoing and incoming labels without delaying the underlying value change. Set `data-selection-effect="fade"` or `"off"` on the select to change that behavior. With plain HTML, call `const detach = selectionMotion(select)` after mounting and `detach?.()` on removal. Unsupported browsers keep the native picker.

For short display values, `valueMotion` blends the old and new text over `--ob-select` without replacing the control. Use a stable outer span and put the current text in its child. Numeric changes shift up or down; `undefined` disables the effect. The initial value renders immediately. Try the deck quantities, draft slots and Comic Desk unread badge in **Showcase**.

```svelte
<script lang="ts">
  import { valueMotion } from '@chrisjobando/obando-ui/refined';
  let { count }: { count: number } = $props();
</script>

<span class="ob-value" use:valueMotion={count}><span>{count}</span></span> unread
```

See `lab/ComponentReference.svelte` for the live `#reference` examples. Place `ob-cover` on a cover inside a selectable row for a 2° hover tilt, and `ob-reveal` on newly mounted preview content. For sliding tabs, set `--ob-tab-count` and zero-based `--ob-active-tab` on the `ob-tabs` tablist. Duplicate each button's text in an `aria-hidden="true"` span with its zero-based `--ob-tab-index` so the ink changes over the moving fill. The caller owns tab selection, keyboard handling and panel relationships. Experimental studio settings are not package defaults.

## Optional dot parallax

Keep the interactive surface stationary. The decorative layer moves up to 6px horizontally and 5px vertically with a fine pointer, plus a small scroll offset. Touch uses scroll only. The background stays static without JavaScript and when reduced motion is enabled.

```svelte
<script lang="ts">
  import { parallax } from '@chrisjobando/obando-ui/parallax';
</script>

<div class="ob-depth">
  <div class="ob-dots" aria-hidden="true" use:parallax></div>
  <!-- Put foreground content here. -->
</div>
```

For plain HTML, call `const layer = parallax(element)` on the mounted `.ob-dots` element and call `layer.destroy()` on teardown. Omit the action to keep the dots static. The 4% surface dither is a separate, stationary texture.

## Run the pull request checks

Use Node 24, the pnpm version pinned in `package.json` and `tar`. From the repository root:

```sh
pnpm install --frozen-lockfile
node --test scripts/release-notes.test.mjs
pnpm check:pack
pnpm check:types
pnpm build:guide
pnpm exec playwright install --only-shell chromium
pnpm test:guide
pnpm test:lab
pnpm test:visual # Windows only
```

`check:pack` builds `dist` through `prepack`, creates `obando-ui.tgz` and checks the files inside it. To check an existing archive without rebuilding, run `pnpm verify:pack path/to/archive.tgz` from the same checkout. The remaining checks reuse `dist`, so start with `check:pack` after changing the library.

`test:guide` runs the offline component and navigation interaction tests and axe scans of all 13 component examples on light desktop and dark mobile, including the open action menu, dialog and drawer. On Linux, add `--with-deps` to the Playwright install command to install system dependencies.

Run `test:visual` **on Windows** with Playwright's bundled Chromium, as in CI. It compares each example (overlays open) with checked-in light and dark screenshots at desktop and mobile widths. For an intentional change, run `pnpm test:visual --update-snapshots=changed`, review the changed PNGs under `reference/examples.spec.ts-snapshots`, then rerun without the update flag. Don't generate baselines on another OS.

To review a pull request without building locally, open its **Library CI** run in GitHub Actions. Under **Artifacts**, download **obando-ui-guide**, unzip it and open `guide.html` in a browser. The guide runs offline. The Chromium suite checks all 13 component examples in that same file.

For browser failures, unzip the **playwright-report** artifact and run `pnpm exec playwright show-report path/to/extracted-folder`. Open the failing test for the axe rule and affected element or the expected, actual and diff images.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the guide source, local checks and how to report a problem. When updating the companion app, keep the package version, archive filename, starter dependency and lockfile in sync.

Maintainers: [release the archive and host the guide](docs/releasing.md).

## License

The original code and documentation are [MIT licensed](LICENSE). IBM Plex Sans and Outfit are licensed separately under the [SIL Open Font License 1.1](FONT-LICENSES.txt). Keep both font notices and their license terms when redistributing the fonts.
