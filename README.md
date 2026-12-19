# Obando UI

Standalone CSS and 12 optional, typed Svelte 5 components for forms, actions, overlays and feedback. The stylesheet includes light and dark themes, responsive layouts and two locally hosted fonts. You don't need SvelteKit, Tailwind or a theme provider.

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

Open `guide.html` in a browser. It works offline without a development server. The library files are in `dist/`.

## Use Obando UI in an app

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

Obando UI isn't published to npm. [Download and verify a release archive](docs/releasing.md#verify-and-install-the-archive) or run these commands in the **library** checkout after installing dependencies. Use the version from [package.json](package.json) (shown for `0.2.1`):

```sh
pnpm pack --out obando-ui-0.2.1.tgz
pnpm verify:pack obando-ui-0.2.1.tgz
```

Packing rebuilds `dist/` but doesn't include `guide.html`. If you already have the `.tgz` from [project-starter](https://github.com/chrisjobando/project-starter/tree/main/vendor), skip packing. Copy the archive into your **app's** `vendor/` directory and run this from the app root:

```sh
pnpm add ./vendor/obando-ui-0.2.1.tgz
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

## Component contracts

| Component | Use | Interaction |
| --- | --- | --- |
| `Button` | Primary by default; use `variant="secondary"` for alternatives. Pass `type="submit"` explicitly. | Native Enter/Space activation. `busy` disables repeat clicks; provide descriptive busy text. |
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
- Durations: 100ms press, 140ms selection, 160ms menu, 220ms drawer. The OS reduced-motion preference makes these instant. Check real keyboard and touch behavior, long labels, contrast and zoom in the consuming context.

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
pnpm test:visual # Windows only
```

`check:pack` builds `dist` through `prepack`, creates `obando-ui.tgz` and checks the files inside it. To check an existing archive without rebuilding, run `pnpm verify:pack path/to/archive.tgz` from the same checkout. The remaining checks reuse `dist`, so start with `check:pack` after changing the library.

`test:guide` runs the offline component and navigation interaction tests and axe scans of all 12 component examples on light desktop and dark mobile, including the open action menu, dialog and drawer. On Linux, add `--with-deps` to the Playwright install command to install system dependencies.

Run `test:visual` **on Windows** with Playwright's bundled Chromium, as in CI. It compares each example (overlays open) with checked-in light and dark screenshots at desktop and mobile widths. For an intentional change, run `pnpm test:visual --update-snapshots=changed`, review the changed PNGs under `reference/examples.spec.ts-snapshots`, then rerun without the update flag. Don't generate baselines on another OS.

To review a pull request without building locally, open its **Library CI** run in GitHub Actions. Under **Artifacts**, download **obando-ui-guide**, unzip it and open `guide.html` in a browser. The guide runs offline. The Chromium suite checks all 12 component examples in that same file.

For browser failures, unzip the **playwright-report** artifact and run `pnpm exec playwright show-report path/to/extracted-folder`. Open the failing test for the axe rule and affected element or the expected, actual and diff images.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the guide source, local checks and how to report a problem. When updating the companion app, keep the package version, archive filename, starter dependency and lockfile in sync.

Maintainers: [release the archive and host the guide](docs/releasing.md).

## License

The original code and documentation are [MIT licensed](LICENSE). IBM Plex Sans and Outfit are licensed separately under the [SIL Open Font License 1.1](FONT-LICENSES.txt). Keep both font notices and their license terms when redistributing the fonts.
