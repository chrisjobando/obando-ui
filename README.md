# Obando UI

Obando UI is the component library for the **Obando Design System**. It includes standalone CSS and 46 optional, typed Svelte 5 components for navigation, forms, actions, overlays and feedback. The stylesheet supports light and dark modes, responsive layouts and two locally hosted fonts. You don't need SvelteKit, Tailwind or a theme provider.

**[Open the interactive guide](https://ui.chrisobando.dev/)** · [Companion app: project-starter](https://github.com/chrisjobando/project-starter) · [Contributing](CONTRIBUTING.md)

[![Obando UI in dark mode: the Button example after one click, with keyboard guidance and the Svelte source.](docs/guide.png)](https://ui.chrisobando.dev/#Button)

The 0.7 guide opens at **Button**. Choose a destination in the sidebar or use the **Explore**, **Topic** or **Pattern** picker on a phone. Browser Back and Forward follow your visits.

**Components** and **Patterns** show one example at a time with its source expanded. Below the code, **Next** names the following example. Select it or start a fresh scroll or swipe at the bottom to advance. At the top, scroll up again to go back. Both directions land on the example heading. The previous and next buttons beside the heading work without scrolling. **Foundations** stays on one continuous page; its index and URL follow the topic you're reading.

Try **Add one**, then **Reset** to restart the demo. Leaving an example and coming back also starts it fresh. **Hide code** collapses the source without resetting the demo. **Copy code** copies the full [Svelte example](reference/examples/Button.svelte) even when it's collapsed.

**Momentum** controls the live examples and smooth jumps within the guide, not the surrounding preview toolbar. Turn it off for instant navigation with the same styling. Reduced motion and forced colors take priority. Hover or focus the switch, or tap **On** or **Off**, to see how to [disable motion in your app](#match-the-guide-in-your-app).

Use the header to switch sections. Each has its own index:

- **Components** groups the controls under **Inputs & actions**, **Navigation**, **Content & layout** and **Feedback & overlays**. Search the sidebar by component or group. The previous category names (Actions, Forms, Data display, Utilities, Feedback and Overlays) still work.
- **Foundations** links directly to the color, type, spacing, surface and motion specimens and the working form. Try `#foundation-form` or `#foundation-motion`.
- **Patterns** compares seven decisions: undo or confirm (`#Patterns`), retry or check status (`#Patterns/recovery`), in-place or dialog editing (`#Patterns/editing`), action menus or dropdowns (`#Patterns/menus`), sidebars or drawers (`#Patterns/navigation`), validation timing (`#Patterns/validation`) and loading, empty or error states (`#Patterns/states`). **Built with** links to the components in each example. **Related patterns** takes you back from a component to its uses.

## Build from source

Use Node.js 24 and pnpm 10.33.1. Clone the repository or [download the source ZIP](https://github.com/chrisjobando/obando-ui/archive/refs/heads/main.zip) and open the extracted folder instead of running the first two commands.

```sh
git clone https://github.com/chrisjobando/obando-ui.git
cd obando-ui
pnpm install --frozen-lockfile
pnpm build
```

Open `guide.html` for the component reference or `style-lab.html` for the design playground. Both work offline. The library files are in `dist/`. See [Match the guide in your app](#match-the-guide-in-your-app) for motion settings and migration from 0.6.

## Use Obando UI in an app

### Open C logos

Import `@chrisjobando/obando-ui/brand/glasses.svg` for the adaptive logo. It follows the embedding page's CSS `color-scheme`. For a fixed background, use one of these SVGs instead:

```js
import lightLogo from '@chrisjobando/obando-ui/brand/glasses-light.svg'; // Ink violet rims, Pewter wire, blue lenses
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

Obando UI isn't published to npm. [Download and verify a release archive](docs/releasing.md#verify-and-install-the-archive) or run these commands in the **library** checkout after installing dependencies. Use the version from [package.json](package.json) (shown for `0.7.1`):

```sh
pnpm pack --out obando-ui-0.7.1.tgz
pnpm verify:pack obando-ui-0.7.1.tgz
```

Packing rebuilds `dist/` but doesn't include `guide.html`. If you already have the matching `.tgz` from [project-starter](https://github.com/chrisjobando/project-starter/tree/main/vendor), skip packing. Copy the archive into your **app's** `vendor/` directory and run this from the app root:

```sh
pnpm add ./vendor/obando-ui-0.7.1.tgz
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

## Development-only local preview

**New in 0.6.1:** import `PreviewShell` from `@chrisjobando/obando-ui/preview` to switch between Desktop, Tablet and Mobile without remounting the app. This optional Svelte 5 entry is separate from `/svelte`, `/refined` and the stylesheet. The 0.6.0 release has the `Preview` toolbar but not the shell.

The shell places an optional **Demo tools** row below the **Local preview** selector. Only the app viewport changes size. The controls stay at browser width, and the app keeps its own banner landmark. Supply the tools as a snippet; keep fixture actions, profiles, authentication, routing, storage and the app's existing Momentum lifecycle in the consuming app.

Import `style.css` once as usual. The shell imports its own small layout stylesheet. This example belongs in a **development-only wrapper module**:

```svelte
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { PreviewShell, type PreviewView } from '@chrisjobando/obando-ui/preview';

  let { children: app, tools }: { children: Snippet; tools?: Snippet } = $props();
  let mode = $state<PreviewView>('desktop');
</script>

<PreviewShell bind:mode {tools}>
  {#snippet children(viewport)}
    <div style:width={`${viewport.width}px`} style:height={`${viewport.height}px`} style:overflow="auto">
      {@render app()}
    </div>
  {/snippet}
</PreviewShell>
```

| API | Contract |
|---|---|
| `mode` | Bindable `desktop` (default), `tablet` or `mobile`. The app may restore/persist it in its existing per-tab storage. |
| `children(viewport)` | One unkeyed, structural app mount. Receives `{ width, height, scale }`. Supply the existing native app or its original iframe; do not key or navigate it when mode changes. |
| `tools` | Optional snippet containing app-owned controls. If supplied, the shell renders one `[data-preview-tools]` target **inside its outer header**, below the selector. Omit the snippet entirely outside demo mode. An empty snippet reserves a target for an app-owned external mount. |
| `previewViewport(mode, availableWidth, availableHeight)` | Shared sizing helper; rejects invalid modes, negative sizes and nonfinite sizes. `isPreviewView(value)` validates a stored mode. |

Mobile is **390 x 844** and Tablet **768 x 1024** CSS pixels. Desktop is at least **1280** pixels wide and has no preset height cap. The app scales down to fit the real available stage width; its height is limited to the remaining stage height divided by that scale. The shell measures the stage again when tools wrap, mount or disappear. It does not animate resizing.

The toolbar retains the existing `Preview` layout: 52px tall, a 154px selector below 384px and a 298px selector from 384px up. Its title and size are visually hidden below 640px, but buttons keep their accessible names. Arrow keys wrap through the modes and move focus. Existing theme, forced-color and reduced-motion behavior remain unchanged. Use wrapping layouts, semantic labels and keyboard-accessible controls for the tools, including at 320px.

The app inherits `--view-width`, `--view-height`, `--toolbar-height` (selector plus tools) and `--fit`. A direct child iframe fills the viewport automatically. The shell never creates an iframe, changes its `src`, intercepts navigation, resets scrolling or mounts another app-root enhancement. Preserve those responsibilities in the original host. Same-document apps should use container queries for simulated responsiveness: resizing a wrapper does **not** change `window.innerWidth`, viewport media queries or native top-layer dialog positioning. Existing app-specific dialog sizing/insets must remain local.

### Keep it out of production

Gate the **import of the development wrapper**, not just its rendered markup:

```ts
if (import.meta.env.DEV) {
  const { start } = await import('./local-preview');
  start();
}
```

Keep the production app entry unchanged. In SvelteKit, restrict preview routes to local development on both server and client. Preserve the same server-rendered app or iframe during hydration. Verify that production output contains neither the shell nor the fixture tools; hiding a static import behind `{#if dev}` alone is not enough.

To preview the guide in the shell, run `pnpm build` and `pnpm lab:dev`. Open **http://127.0.0.1:4187/**. It redirects to `/reference/local-preview/`, which loads the packaged toolbar and the built `guide.html` in one persistent iframe. Changing the viewport keeps the current example and its state.

The address bar follows the guide. Bookmark a component (`/reference/local-preview/#FilterBar`), pattern (`#Patterns/states`) or foundation topic (`#foundation-form`) to return directly to it. **Open standalone guide** opens the same destination without the shell.

After library changes, rerun `pnpm build` to refresh both the shell and the guide. For guide-only edits, run `pnpm build:guide`.

## Design playground

Run `pnpm lab:dev` and open `http://127.0.0.1:4187/lab.html` to try Obando UI without changing the library defaults. `pnpm build` also generates `style-lab.html`, a standalone offline copy beside the component reference. To build just the playground, use `pnpm lab:build`.

Open **Extras → Search & compare** (`style-lab.html#search-compare`) to try the [four search and comparison components](#search-filter-and-compare-in-07) together with nine Comic Desk series. Search for `Northstar` and choose **Unread** to see the result count inside the search field.

**Filter count** sets how many filters are available. In **Chips** mode, **Collapse after** limits how many stay visible. **Fit one row** independently moves chips into **More filters** when the row runs out of room. If both are on, the smaller limit wins. Choose **No limit** and turn off **Fit one row** to let all chips wrap. **Menu** puts every filter in a dropdown. Applied menu options appear as removable chips. Changing layout keeps your filters; shrinking the sample clears only options that are no longer available.

Select a library row or type `Field` in **Add a series**. **Details** shows the publisher and year when provided. **The Ferry Home** demonstrates a title-only suggestion in the same list. **Titles** hides details for all suggestions. Arrow keys highlight suggestions, Enter adds one and Escape cancels.

**ComparisonTable** offers both **Columns** (default) and **Rows**. Switching layouts keeps your selected series and **Differences only** setting. The first column and header row stay pinned, each showing a thin Layered edge only while data passes behind it. **Reset samples** restores the initial choices without changing the theme or saved favorites.

Open **Extras → Test bench** (`style-lab.html#test-bench`) to try four independent examples. **Reset all examples** restores the starting data without changing your theme or saved comparisons.

- [ReorderableList](lab/ShortlistStudy.svelte): use `itemContent(item, index)` for status and actions alongside the grip. Keep `label` short for move buttons and announcements. The app manages focus after removing an item.
- [Accordion](lab/ValidationStudy.svelte): submit the empty form with the section closed. The form validates, sets `open` to the invalid section ID, then waits for `tick()` before focusing the field. Keep native `<details>` for independent disclosures that don't need controlled expansion.
- [Select](lab/SelectStudy.svelte): repeat an add command, then choose an unavailable game to see the last successful choice restored.
- [Dropdown](lab/StickyStudy.svelte): keep the trigger and sticky bar in the same local stacking context. Use `bind:open` to raise the trigger's container above the bar only while expanded. Raising the panel alone cannot move it above a sibling of its parent stacking context.

**Extras → Light mode logo** (`#logo`) compares the previous Garnet mark with the approved Ink violet rims (`#60398e`) and Pewter wire (`#858296`). Adjusting colors affects the preview only. The dark logo is unchanged.

All six approved interaction studies are under **Extras**. They use local Comic Desk samples. The honeycomb behind them scrolls at quarter speed, or with the page when reduced motion is enabled. **Reset** or leaving a study clears its trial, not your Style lab settings or favorites. Nothing is sent or scheduled.

In **Extras → Undo or confirm?** (`#undo`), the approved **Lift** motion fades the row and moves it up 8px as the gap closes over 240 ms. Undo within ten seconds, or wait and add it back. **Confirm first** uses the same motion after confirmation. **Slow motion** plays removal and restoration at quarter speed without extending the ten-second window.

Open **Extras → Feedback and recovery** (`#recovery`) to send a recommendation. **Rejected** offers a retry. **Unconfirmed** checks the original delivery without increasing the attempt count.

Open **Extras → Gesture physics** (`#gestures`) to try the approved combination of **Release velocity** and **Edge resistance**. Flick a cover or drag past an edge. **Reset** turns both back on.

Open **Extras → Progressive disclosure** (`#disclosure`) to try both approved editors. **In place** swaps the list and reminder editor inside the same panel. **Adaptive sheet** opens at the bottom on phones and in the center on larger screens. Both use the **Advanced settings** accordion and return focus to the edited row.

Open **Extras → Semantic zoom** (`#zoom`) to try the approved **Drill-down** with 220 ms transitions in both directions. Find **Signal / Noise** under **Northstar Press**, then use the breadcrumbs to return. **Density** and **Original tabs** remain available for comparison.

Open **Extras → Tooltips** (`#tooltips`) to try the approved **Shared delay**. Hover for 500 ms, then move to a neighbor within 350 ms. The next hint fades in immediately over 80 ms without moving. Tab or tap for an immediate hint.

**Extras** also contains **Dropdown**, **Feedback**, **Interaction studio**, **Motion**, **Navigation**, **Reference**, **Showcase**, **Style lab** (`#styles`), **Surface studio**, **Test bench**, [Touch studio](#touch-studio), **Turn alerts** and **Typography**. Their links also work offline.

Open **Extras → Dropdown** (`style-lab.html#dropdown`) to filter a reading list. Check **Available** and **Favorites** together, then **Apply** to see the matching books. **Clear all** clears the draft choices. Escape or clicking outside discards unapplied edits in this example. Turn on **Slow motion** to watch the chevron reverse when you toggle the panel.

Open **Extras → Turn alerts** (`style-lab.html#turn-alerts`) to try two independent `Switch` controls inside a `Dropdown`. Each change takes effect immediately without closing the panel. Enable turn sound to hear a sample, then choose **Simulate turn** to replay it. Browser alerts are simulated on the page without requesting notification permission.

Open **Extras → Showcase** (`http://127.0.0.1:4187/lab.html#showcase` or `style-lab.html#showcase`) to use one sample app at a time. Use the app picker to switch between MC Deck Builder, PokeDrafter, Comic Desk, Update Hub and Session settings. Each app starts fresh when selected. **Dark mode** changes the theme without resetting your work. **Full screen** hides the browser chrome where supported; press Escape to exit. **Playground** returns to the Style lab without replacing your comparison or favorites.

In **Style lab**, compare two independently styled previews of the component gallery, MC Deck Builder, PokeDrafter, Comic Desk or Update Hub. These are representative workflows with synthetic data, not connected copies of those apps. Deck edits, draft picks, comic actions and update approvals affect only the playground; they never access accounts, files, devices or application services.

Use **Dark mode** in the header to switch the whole playground, including both previews and their dialogs. Each pane has its own background, container dots, button treatment, accent, density and motion. Settings and named favorites stay in this browser; they do not update the design system or sync to the original applications. Loading a favorite also restores its theme for the whole playground. Use `pnpm test:lab` for the playground's focused browser checks.

Both previews start with the same controls, fine honeycomb at 25% scroll speed, 2% container dots, violet accents and text-only secondary actions. Change **Appearance settings** or **Motion** in one pane to compare it with the other. **Reset defaults** restores the starting pair. Older comparisons and favorites retain their appearance and grid settings, but no longer switch interaction styles.

Try the paired **+ / −** quantity keys in MC Deck Builder. In PokeDrafter, select a different species to see the HP, Attack and Speed meters move from the previous values. Selection does not draft a pick. On narrow screens, the current pick and actions stay within reach while you scroll the pool.

In Comic Desk, filtering keeps details and actions on a visible series. In Update Hub, each queue retains its selection, but **Review selected** only includes the current queue. In Session settings, reviewing a blank name returns focus to the field and its error.

Once you save a favorite, choose a **Saved baseline**, then **Compare from baseline**. Both panes receive that favorite's scene and styling; A starts **Fixed** and B uses **Deep parallax**. The favorite is not modified. When upgrading an older comparison, the page takes A's theme. Older favorites retain their own theme; mouse-following and static modes become **Natural**, and scroll-only becomes **Deep parallax**.

Scroll **inside** either preview, or focus its frame and use the arrow or Page Down keys. **Fixed** keeps the grid stationary. With **Deep parallax**, adjust **Grid speed** live from 0% (fixed) to 100% (natural). **Natural** scrolls the grid with the content. **Hover illumination** lights the pattern near the pointer without moving it sideways. Reduced motion matches the grid to the content and disables illumination.

### Touch studio

Open **Extras → Touch studio** at `http://127.0.0.1:4187/lab.html#touch` or `style-lab.html#touch`. **Button feedback** compares the previous behavior with **0.7.1** on one book. Hold **Next page** to compare when the button recesses and tap **Previous** to check that the tint clears. Both **Bookmark** controls toggle in one tap; only the labeled example opts into `showLabel`. **Reset trial** restores the active study without touching saved comparisons.

Use **Study** to compare the shared controls with their earlier behavior. The comparison toggles and alternative swipe shapes are playground-only.

- **Directional press** (`#touch/direction`): press near opposite edges of the button. Compare how the face responds without moving the hit area.
- **Drag controls** (`#touch/controls`): drag the switch thumb or slide across the segments. Reverse direction before releasing and compare that with an ordinary tap.
- **Swipe navigation** (`#touch/navigation`): **Full** is the approved shape and the reset default. Drag halfway from **Books** to **Lists**, pause, then reverse. Full adds weight to the navigation hover curve. Compare **Plain** (straight), **Taper** (the hover shape) and **Trail** (a longer back edge). All settle to the same line. Turn off **Live underline** to wait for selection instead. The links and arrow keys also work without dragging.

**Size preview** changes layout, not input. For touch on a desktop, use [Chrome Device Mode](https://developer.chrome.com/docs/devtools/device-mode#type) or run `pnpm lab:touch`. The command rebuilds the offline playground and opens it in an isolated Chromium window. If you have only the headless test shell, install the full browser first with `pnpm exec playwright install chromium`.

In that window, switch **Touch input** off and on at the same width. With it on, clicks become taps and dragging scrolls or moves the **Page** slider. The toolbar reports pointer and hover capabilities; **Last input** reports what the sample received. Change **Mobile**, **Tablet** or **Desktop** without resetting the example, or use **Extras** to try other studies. Close the window to finish. This emulates Chromium input, not a physical phone or tablet.

#### Weight transfer

In **Study**, choose an example under **Weight transfer**. Start with `http://127.0.0.1:4187/lab.html#touch/weight/carousel`. Turn **Weight transfer** (or **Lift and drop** for reordering) off to compare the same selection without the extra movement. Use **Slow motion** where available to inspect the landing. Reduced motion and forced colors turn off the extra motion automatically. These are playground comparisons, not new component props.

| Study | Try it |
|---|---|
| BottomNav (`#touch/weight/bottom-nav`) | Swipe the list. The Full underline gathers above the next icon. |
| Carousel (`#touch/weight/carousel`) | Pause halfway between views. The active dot gets thinner as it stretches and rounds off again at a stop. |
| Segmented controls (`#touch/weight/segments`) | Drag Text size in both directions. The leading edge widens while the labels stay still. |
| Switch (`#touch/weight/switch`) | Drag the Bold text thumb slowly. It compresses during travel; the sample changes only on release. |
| SideNav (`#touch/weight/side-nav`) | Go from **Library** to **Finished** and back. The thicker edge of the highlight follows the direction of travel. |
| Stepper (`#touch/weight/stepper`) | Change steps and watch the pulse travel along the connector. |
| ReorderableList (`#touch/weight/reorder`) | **Lift and drop** uses the same raised row as the main component. Turn it off to compare the earlier drag behavior. |
| Pagination (`#touch/weight/pagination`) | Compare a short hop and a jump across the page numbers. The highlight reaches toward the destination. |

#### Fluid motion

In **Study → Fluid motion**, compare **Previous** with **Pulled**, the shared 0.7.1 treatment. Start at `http://127.0.0.1:4187/lab.html#touch/fluid/dot`. Drag the lower carousel halfway and hold: the dot narrows as its rounded back stretches out. Release to select or press Escape to cancel. **Play both** moves both examples to the same destination.

Try the TopNav underline (`#touch/fluid/underline`), BottomNav underline (`#touch/fluid/bottom-nav`) and Stepper pulse (`#touch/fluid/pulse`) at normal speed, then use **Slow motion** to inspect a reversal. The navigation line stretches along a straight path. The Stepper fills a fixed rail without moving the labels or stops.

### Navigation review

Open **Extras → Navigation** (`style-lab.html#navigation`) to try the four packaged navigation components in Reading Room. Choose **TopNav**, **BottomNav**, **SideNav** or **NavDrawer** under **Navigation type**. TopNav and BottomNav use a lighter underline on hover and the Pulled shape when the destination changes. SideNav moves the row highlight toward the new page. **Menu** opens NavDrawer inside Reading Room; choosing a destination closes it immediately. Each layout keeps the current page and reading preferences. Use Back and Forward to revisit pages.

### Momentum and motion

Open **Extras → Motion** (`style-lab.html#motion`) to compare **Solid** and **Momentum**, starting with **Accordion**. Choose a demo from the alphabetical sidebar, or scroll the same list horizontally on smaller screens. Try either sample to update both, or choose **Play both**. Each example keeps its own state.

The examples are Accordion, Button, Carousel, Checkbox, Drag and drop, Drawer, Dropdown, Indicator, NavDrawer, Pagination, RadioGroup, Selectable cards, SideNav, Slider & Meter, Stepper, Switch, TabGroup, Text field and Tooltip. In Drag and drop, drag a book by its grip, use the up and down buttons, or focus the grip and press the arrow keys.

Move the pointer toward the opposite end of the Momentum switch or toward an inactive tab. The thumb or highlight leans toward the target without changing the selection. Move away to release it, or click to complete the movement. Text-only labels stay put; the indicator or handle provides the cue. A slider's position represents a value, so its thumb stays put on hover and stretches around its center during a drag.

In TabGroup, try **Books → Lists** and then **Books → Notes**. Longer jumps stretch the marker farther, even when travel time reaches its limit. The same rule applies to the dots in Carousel and Stepper and the highlights in NavDrawer, Pagination and SideNav. Moving markers travel slightly past their target and snap back once. In RadioGroup, the dot shrinks toward the next option and emerges from its near edge without crossing the labels. Stretch and squeeze vary slightly between movements, but stay consistent throughout each slider drag. **Slow motion** plays the transitions at quarter speed. With reduced motion enabled, both samples update immediately.

### Interaction studio

Choose **Extras → Interaction studio** or go to `http://127.0.0.1:4187/lab.html#interactions`. Hold a button, open the dropdown, or toggle a selection and move away to compare momentary and persistent press states. **Reset controls** starts the exercise over without touching saved favorites.

Raised buttons and menu items show a crisp 2px inset while pressed. Selected tabs keep the 2px inset after release. Checkboxes, switches and radio buttons use a lighter 1px inset when selected, with no blur.

Use **Tab style** to compare **Sliding segment**, **Sliding underline** and **Separate keys** without resetting your edits. Click a preset or use Left/Right, Home and End on the tabs. The panel changes immediately; only the indicator travels, and it snaps into place with reduced motion.

The sliding segment uses the full accent in both themes, with dark lettering over the moving fill. Hover over **Preset name** to try **Caret reveal**. A caret fades in once at the end of the text and stays still. Click anywhere to place the real caret. Focus the input, open **Sound** or select **Keep notes** to see the same crisp 2px inset at the top. Keyboard focus uses a distinct 2px outline. Browsers that support customizable selects also show a rotating chevron and full-accent selected option; other browsers keep their native picker.

### Surface studio

Choose **Extras → Surface studio** or go to `http://127.0.0.1:4187/lab.html#surfaces`. **Layered**, a muted 1px edge, matches the guide. Compare it with **Balanced** (2px with a slight offset) and **Dimensional** (3px accent edge). Change **Accent**, toggle **Dark mode**, or drag **Container dots** between 0% and 4% to compare textures.

Open **Series** to inspect the dropdown, **Edit card** for a dialog, and **Details** for a drawer. Saving a title updates the sample card and notification in that column only. Dismiss or restore the notification to compare it against the container. **Reset samples** restores all three reading queues without changing the palette, texture, or saved Style lab favorites. Sample edits last only while this studio is open.

### Feedback, typography and reference

**Feedback** (`#feedback`) compares the **Subtle lift** baseline (3px in 160ms) with **Soft lift** (6px in 220ms). Use **List actions → Preview list** to compare menu and dialog entrances. Submit an empty address for validation or choose **Use sample email** to try sending. Cancel during loading, or enable **Fail next send** to try recovery with **Retry**. These are local simulations; nothing is sent or saved. Reduced motion removes both transitions.

Both samples start with **Spinner + check**. Use **Button feedback** to compare **Progress + check** or **Label only**. **Try both** fills blank addresses with sample data and starts the two simulations together. A successful button shows **Sent** briefly, then **Send again**. The confirmation remains visible.

**Typography** (`#typography`) keeps **Editorial** (Outfit headings and IBM Plex Sans text) as the baseline alongside **Desk view** (IBM Plex Sans throughout). Match the density and weights to isolate the typeface, or adjust one sample at a time. **Reset samples** restores both starting points.

**Reference** (`#reference`) groups the components under Actions, Forms and Feedback. In **Actions**, check **Simulate busy** to hold the bookmark button in its saving state. Uncheck it to see **Spinner + check** finish with a brief **Saved** confirmation. This does not change the bookmark.

In **Forms**, choose a **Field focus** treatment and click or tap **Series title** and **Reading note**. Compare **Gentle press** (a recessed top edge), **Accent sweep** (a line spreading from the center), **Soft tint** (a change in fill) and **Inner line** (the original). Switching treatments keeps your edits. Tab between the fields to see the keyboard focus ring.

Toggle **Notes** while **Covers** is checked to see the **Include all extras** mark transition between partial and full selection.

Opening **Read next** uses the same crisp 2px inset as **Gentle press**. Dropdown samples use **Layered** (a muted 1px menu edge) and **Shift** (a 2px label transition). Dropdown and action menus use **Subtle lift** (3px in 160ms). In Reference, compare **Shift**, **Fade** and **Off** for the selected label. Browsers without customizable selects and users who prefer reduced motion get an immediate label change.

Under **Reference → Feedback**, **Subtle lift** is the dialog baseline. The dialog rises 3px using the dropdown's 160ms timing and easing. Dialogs and drawers use a text-only **Close** action and dim the page with a 2px backdrop blur. Use **Dialog entrance** and **Open dialog** to compare Subtle lift with Gentle scale, Backdrop only and Original fade. These options affect only the sample dialog, not drawers or library defaults.

**Notice** shows all five states. Each uses a 2px leading edge and a 6% background tint: the accent for info, loading and empty, green for success, and red for errors. The message stays in the regular text color.

## Component contracts

### Search, filter and compare in 0.7

Import these controls from `@chrisjobando/obando-ui/svelte` with `style.css` loaded. Each linked example is also available in the guide. The [combined playground](lab/SearchCompareStudio.svelte) keeps the comparison independent of the search results.

- [SearchField](reference/examples/SearchField.svelte) filters a list through `bind:value`. Pass `label`, the matching `count` and optionally `total` and `resultLabel` for an inline count. The app computes the results. Escape and **Clear search** clear the query and return focus to the native search input. `clearLabel` overrides the button name.
- [Combobox](reference/examples/Combobox.svelte) adds a choice from `options` with unique `{ value, label }` pairs. Each option can include `detail`, `keywords` and `disabled`. The input searches labels and keywords; a missing detail takes no space. Up and Down skip disabled choices. Enter or a tap calls `onpick(option)` and clears the input for another pick. Escape and Tab dismiss without picking. The app owns the selection. Set `label`, and optionally `optionsLabel`, `listLabel` and `emptyMessage`.
- [FilterBar](reference/examples/FilterBar.svelte) takes a group `label`, `options` with distinct `{ value, label }` entries and `bind:selected` for the selected value strings. Apply the criteria in the app. In `mode="chips"` (default), `collapseAfter` defaults to 3 and `fitOneRow` to `true`. The smaller limit wins. Pass `collapseAfter={null}` for no count limit or `fitOneRow={false}` to allow wrapping. `mode="menu"` puts all choices in a dropdown. Space toggles a choice, Escape closes the menu and an applied chip removes its filter. `menuLabel` and `clearLabel` customize the actions.
- [ComparisonTable](reference/examples/ComparisonTable.svelte) takes a `label`, `items` with stable, unique `id` values, an `itemLabel(item)` function and `fields` with unique labels and `value(item)` functions. An optional field `cell(item)` snippet can render a meter or other content; `differencesOnly` still compares the string or number returned by `value`. Set `orientation="columns"` (default) or `"rows"`. `itemHeading` and `fieldHeading` name the corner cell. Focus the table region and use arrow keys to scroll larger comparisons. Pass `onremove(item)` to show remove buttons. Tab and Shift+Tab bring each button into view with its column label when space allows.
- [Table](reference/examples/Table.svelte) shows one record per row, with the first cell as its row header. Supply `label`, `items` with stable, unique `id` values and `columns` with distinct field `key` values and short `label` strings. Use `numeric: true` for end-aligned numbers or a `cell(item)` snippet to format a value. Pass `onsort` to make the headers buttons. Enter or Space requests `{ key, direction }`, starting with `'ascending'` and toggling to `'descending'`. The app orders the records and passes the current `sort` back to the table. In the guide, switching to `List` preserves that order.

### Opt-in interactions in 0.6.0

Import these components from `@chrisjobando/obando-ui/svelte` with `style.css` loaded. Existing `Button`, `Carousel`, standalone `Tooltip` and `Dialog` usages do not need to change. The linked examples run in the locally built `guide.html` and use simulated data.

- [RecoveryAction](reference/examples/RecoveryAction.svelte): supply `phase`, `label`, `onaction`, `oncheck` and the status message as children. Set `pending` or `checking` immediately when starting work. After a known rejection, `rejected` offers **Retry** via `onaction`. If delivery is uncertain, use `unconfirmed`: **Check status** invokes only `oncheck`. Keep the request identity in your app. Offer `oncancel` only when the operation can be stopped; report `cancelled` only once cancellation is effective. Use `success` for confirmed completion.
- [UndoAction](reference/examples/UndoAction.svelte): supply `phase`, `deadline` (Unix milliseconds), `onremove`, `onundo`, `onexpire` and `onaddback`. Move from `ready` to `grace` with a future deadline only when you can reverse the operation. Recheck the deadline before restoring. Expiry notifies the app, not a server; use `expired` to offer adding the item back. For confirmation instead, provide a `confirmation` snippet and set `confirmed` after removal. `restored` makes removal available again. Use `transition:lift` on keyed rows for the reversible 240 ms movement. In 0.7, `List` applies it for you with `liftChanges`.
- [GestureCarousel](reference/examples/GestureCarousel.svelte): supply `label`, `slides` with unique `id` and `label`, a `slide(item, index)` snippet and zero-based `bind:index`. `momentum` and `resistance` both default to `true` on this component. Provide non-drag controls. Keep the default group role for interactive slides, or use `role="slider"` for purely visual content.
- [TooltipGroup](reference/examples/TooltipGroup.svelte): wrap related `Tooltip` controls in one group. The first hover waits 500 ms. For 350 ms after leaving a visible hint the next hover starts an 80 ms fade without another delay. Set `warmDelay` in milliseconds to add a pause. Focus and tap are immediate. For an icon, supply a noninteractive `content` snippet and an accessible `label`; pass `onclick` and `pressed` for toggle actions.
- [InPlace](reference/examples/InPlace.svelte): use `bind:open`, a `list(show)` snippet and an `editor(close)` snippet. Pass `event.currentTarget` to `show` for focus return. Keep a draft in your app and apply it only on save. For an overlay instead, use `<Dialog placement="adaptive" closeIcon>`: a centered modal becomes a bottom sheet at 40rem and below. `closeIcon` retains the accessible name **Close**. Use `ob-dialog-actions` for right-aligned Cancel and Save buttons.
- [DrillDown](reference/examples/DrillDown.svelte): pass a breadcrumb `label`, a nonempty `path` of `{ id, label }` entries from root to current level, and `onnavigate(index)` to truncate the path. Mark each child trigger with `data-drill-id={child.id}` so returning to a parent restores focus. The application renders the current level and owns the hierarchy. Use links instead when each level needs a URL.

### Vertical pages in 0.7

[GestureCarousel](reference/examples/GestureCarousel.svelte) stays horizontal by default. Set `orientation="vertical"` for Up and Down navigation. Home and End jump to the first and last slides; Escape cancels a drag. Vertical mode mounts only the current slide and, during travel, one adjacent or directly selected slide. Keep state that must survive a visit in the parent. To synchronize a custom indicator, read `getPosition()` on the component instance for the fractional slide position. Use `bind:index` for the actual selection.

Use `--ob-gesture-height` to size an embedded vertical carousel. For a document like the [guide](reference/Reference.svelte), add `pageScroll` to one vertical carousel instead. The browser scrolls the full content, and a fresh gesture at the boundary changes pages. Interactive controls and nested scroll areas keep their own input. In this mode `--ob-gesture-height` is a minimum height (allow for sticky navigation), and `--ob-gesture-gap` sets the space between moving pages.

### Attach a tooltip to an existing control

In 0.7, use a `trigger` snippet to keep the existing control's name, action and descriptions. Apply `{@attach describe}` to that control, not its container. The `label` shortcut still creates a button when you don't already have one.

```svelte
<Tooltip text="Renew each book up to twice.">
  {#snippet trigger(describe)}
    <Button {@attach describe} onclick={showRenewals}>Renewal limit</Button>
  {/snippet}
</Tooltip>
```

See the [working example](reference/examples/Tooltip.svelte) and [grouped controls](reference/examples/TooltipGroup.svelte). Keep tooltip text short and noninteractive.

### Choose navigation by purpose

Use a link when the destination has its own URL, `TabGroup` for local panels, `Stepper` for stages, `Pagination` for results, and `Carousel` for slides. `TopNav`, `BottomNav`, `SideNav` and `NavDrawer` take a navigation `label`, `items` with unique `{ label, href, icon? }` destinations and the `current` href. An optional `icon` is SVG path data in a 24 × 24 view box.

```svelte
<script lang="ts">
  import { TopNav } from '@chrisjobando/obando-ui/svelte';
  let { current }: { current: string } = $props();
  const items = [
    { label: 'Library', href: '/library' },
    { label: 'Reading list', href: '/reading-list' },
    { label: 'Activity', href: '/activity' }
  ];
</script>

<TopNav label="Reading room" {items} {current} />
```

Pass the current route from your app, including on Back and Forward. Links navigate natively. If your router handles navigation, use `onNavigate(item, event)` and call `event.preventDefault()` only when taking over the navigation. Modified clicks keep the browser's normal behavior. Open the matching example in `guide.html` to copy a complete implementation.

For desktop views that must not change the URL, use [SideNav in command mode](reference/examples/SideNav.svelte). Set `mode="commands"`, supply unique `{ id, label, icon?, disabled? }` items and the current ID, and update the view in `onCommand(item, event)`. The sidebar renders native buttons; existing link-based navigation is unchanged.

For a fixed rail or a sidebar inside a drawer, set `collapsible={false}`. This hides the toggle and keeps labels visible without overwriting `bind:collapsed`. Both links and commands accept an optional numeric `count`. Omit it to hide the badge. The circle stays the same size for zero, two digits and `99+`. Above 99, the accessible name and tooltip retain the full number. Try **Large count** in the SideNav example.

### Badges

Use one of `<Badge count={17} />`, `<Badge dot="New activity" />` or `<Badge label="New" />`. Place a badge beside text in `ob-badged-label` or wrap a noninteractive icon with `Badge` to overlay its upper trailing corner. Keep the parent control's accessible name descriptive, including badge information if you supply an explicit label.

Navigation items and `TabGroup` tabs accept `badge: { count: 17 }`, `badge: { dot: 'New activity' }` or `badge: { label: 'New' }`. `SideNav` prefers `badge` over its `count` shorthand. Collapsed sidebars put counts and dots on the icon and reduce text labels to a dot. See the [Badge example](reference/examples/Badge.svelte) for a button, dropdown trigger, accordion summary, tabs and bottom navigation.

### Preview toolbar

Use [Preview](reference/examples/Preview.svelte) in a local development shell. Bind `mode` (`mobile`, `tablet` or `desktop`) and pass the unscaled CSS `width` and `height` of your app viewport plus an optional `scale` ratio. The host owns the presets, frame, demo data and persistence. Resize the same frame instead of remounting the app.

The toolbar follows the surrounding theme. Below 40rem of container width the title and readout remain available to assistive technology. Below 24rem the buttons show icons only. Enter and Space select a view; arrow keys wrap. Drag across the buttons and release to resize, or press Escape to cancel. With Momentum on, only the highlight moves. With Momentum off, reduced motion or forced colors, the selection changes without animation.

### Props and interaction

For custom triggers, choice labels and accordion summaries, keep the snippet noninteractive. Use `label` for the accessible name, including all visible text in the same order. An icon-only control still needs a descriptive label.

| Component | Use | Interaction |
| --- | --- | --- |
| `TopNav` | Place the navigation links in a header. Keep labels short. | Tab and Enter operate real links. The underline tracks `current`. |
| `BottomNav` | Place a few destinations below the main content, with optional icons. | Uses the same keyboard contract as `TopNav`. It does not fix itself to the viewport. |
| `SideNav` | Use `bind:collapsed` for a collapsible sidebar or `collapsible={false}` for a fixed one. | Counts remain visible when collapsed. Links and commands keep their accessible names. |
| `NavDrawer` | Place the trigger inside a `position: relative` container with room for the panel. Use `bind:open` and make covered siblings inert while open. | Close, Escape, the shade or selecting a destination dismisses the panel. The surrounding page stays available. |
| `Pagination` | Pass `label`, `count` and one-based `bind:page`. Update the result set in your app. | A small window of pages and previous/next controls keeps large lists manageable. |
| `Stepper` | Pass `label`, string `steps` and zero-based `bind:index`. | Each step is a button. The fill and pulse move along a fixed rail while the labels stay in place. The app controls the content for that stage. |
| [Carousel](reference/examples/Carousel.svelte) | Provide `label` for the dots, `slides` with `label` and `content` snippets, and zero-based `bind:index`. Optional `slidesLabel` names the slide area. | Drag horizontally or pick a dot. The dot follows the drag; release to select or press Escape to cancel. Focus the slides for Left, Right, Home and End. Only the selected content stays mounted at rest. Nothing advances automatically. |
| `Accordion` | Pass `items` with unique `id`, `label` and `content` snippet. An optional noninteractive `summary` snippet can show a count or icon. `bind:open` holds the open ID or `undefined`. | Enter or Space toggles a single section. Closed sections stay mounted but inert. |
| `SelectableCard` | Pass `selected`, `onclick` and noninteractive children. | Enter or Space activates the button; the pressed state reflects `selected`. |
| [List](reference/examples/List.svelte) | Give a read-only list an accessible `label` and `items` with a stable, unique `id` (string or number), `label`, optional `detail` and optional trailing `meta`. Set `embedded` inside an existing surface. | Native list items add no tab stops. Use `liftChanges` for reversible insertions and removals, not live filtering. Show a `Notice` instead of an empty list when there are no results. |
| [DescriptionList](reference/examples/DescriptionList.svelte) | Describe one record with a `label` and `items` containing unique `label` strings and `value` strings or numbers. Set `embedded` inside an existing surface. | A native `dl` adds no tab stops. `layout="paired"` (default) aligns each label with its value; `"stacked"` places the value underneath. |
| `ReorderableList` | Pass `label` and `bind:items` with stable unique `id` and `label`. Extra fields stay attached. The optional `itemContent(item, index)` snippet replaces the visible label, not the movement controls. | Drag the grip with a mouse or touch. The row lifts on pickup and settles into the new slot on release without delaying the reorder. Escape cancels. Up/Down on the grip and the move buttons work without dragging. The app persists the reordered array. |
| `Tooltip` | [Attach to a control](#attach-a-tooltip-to-an-existing-control) or supply `label` for a standalone button. Keep essential instructions outside the tooltip. | Hover, focus or tap to reveal it. Escape dismisses it without moving focus. |
| `Button` | Primary by default; use `variant="secondary"` for alternatives. Pass `type="submit"` explicitly. | Primary buttons press toward the touch point without moving the target. A completed tap, Enter or Space activates the button. Scrolling or cancellation clears the press. `busy` disables repeat clicks; provide descriptive busy text. |
| [IconButton](reference/examples/IconButton.svelte) | Supply a required `label` and a decorative icon as children. Secondary and icon-only by default. Set `showLabel` when someone needs to identify the action before tapping. Use `aria-pressed` for a toggle. For a secondary icon-only action beside text, `class="ob-inline-icon"` centers a 24px hover background and focus ring inside the 44px target. It does not change toggles. | Both modes keep the same accessible name. A tap, Enter or Space activates the button. A tap clears the hover tint, not a real selection. Attach `Tooltip` for supplemental guidance on hover or focus. |
| `FeedbackCaption` | Put inside a `Button` with `phase` and a visible `label`. `effect` defaults to `spinner`; `progress` and `label` are alternatives. | `sending` shows progress; `sent` shows a check unless using `label`. The application controls timing, disabled state, status announcements and recovery. |
| `TabGroup` | Give the group a `label` and pass `tabs` with unique `value`, `label`, `content` snippet and optional `disabled`. Use `bind:value` for the selected tab. | Left and Right wrap between enabled tabs. Home and End jump to the first and last enabled tabs. Inactive panels stay mounted to preserve edits. |
| `Slider` | Use `label`, numeric `bind:value`, `min`, `max` and `step` for an adjustable range. Add `unit` to clarify the reading. | Native range input with keyboard and touch support. Arrow keys adjust the value. Home and End jump to the limits. |
| `Meter` | Use `label`, `value`, `min`, `max` and optional `unit` for a read-only measurement such as storage used. | The value is available to assistive technology. The fill animates between readings unless reduced motion is on. Use `Slider` for input. |
| [Progress](reference/examples/Progress.svelte) | Supply a `label` and a finite `value`, clamped between zero and a positive, finite `max` (default 100). Omit `value` for an indeterminate task. | Native `progress` adds no tab stop. `paused` stops animation; the app owns updates, cancellation and retry. The indeterminate indicator stays still when motion is off. |
| [Skeleton](reference/examples/Skeleton.svelte) | Supply a loading `label` without an ellipsis. `variant="message"` defaults to `animation="dots"`; `"spinner"` and `"shimmer"` are alternatives. Choose `variant="rows"` for placeholders. Both reserve `rows` of space (positive integer, default 4). | Set `loading` (default `true`) to `false` to show the children. Only the message and optional `loadedLabel` are announced. Reduced motion keeps the feedback static. |
| `TextField` | Pass a visible `label`, `name` and `bind:value`. Use `placeholder="e.g. Alex"` for an example and `hint` for persistent instructions. | Native text controls. Errors replace hints, set `aria-invalid` and are linked to the field. Validate again on the server for real submissions. |
| `Textarea` | Use `bind:value` for multiline text. Accepts the same `label`, `placeholder`, `hint` and `error` as `TextField`, plus native `rows` and `maxlength`. | Enter adds a new line. The field resizes vertically. |
| `Checkbox` | For independent choices or explicit confirmation. Use `bind:checked` and optional `bind:indeterminate`. A `content` snippet can illustrate the accessible `label`. | Space toggles the native checkbox. A mixed mark does not change the form value; only checked controls submit. |
| `RadioGroup` | One selection from unique `{ value, label, disabled?, content? }` options. Give each group a distinct `name`, a `label` and `bind:value`. Use `segmented` for compact choices such as [theme icons](reference/examples/RadioGroup.svelte). | Native fieldset and legend; arrow keys move within the group. Drag across segments and release on an enabled option to select it. Escape cancels. `required` and `error` apply to the group. Keep `content` noninteractive and free of IDs: the moving fill uses a decorative copy. |
| `Switch` | Use a stable `label` and `bind:checked` for a setting that changes immediately. | Tap or press Space to toggle the native checkbox. Drag the thumb to preview the setting, then release to apply or press Escape to cancel. Reduced motion removes the transition. |
| `Select` | Single string `bind:value` and unique `{ value, label, disabled? }` options. Mix in `{ label, options, disabled? }` groups for native `optgroup` sections. `onchange` receives the native event after the binding updates. Assign the prompt or last accepted value to the binding to reset or reject a choice. | Native keyboard and touch selection. Browsers without customizable selects keep the OS popup. |
| `SelectableRow` | Controlled `selected` boolean and `onclick`. Supply text or spans, not nested buttons. | In forced colors, an inset selection edge and checkmark stay distinct from the dashed keyboard focus outline without resizing the row. |
| `ActionMenu` | Short list of `{ label, run, disabled? }` actions with distinct labels. Add `chevron` for a disclosure arrow that animates with Momentum on. | Native buttons, Tab, arrows, Escape and outside dismissal. The menu fits the visible space inside scrolling or clipped containers and scrolls internally when needed. |
| `Dropdown` | Use a `label` and custom content for related controls such as filters. Optionally `bind:open` or set `disabled`. A noninteractive `trigger` snippet can show an avatar inside the button; set `chevron={false}` to omit the arrow. See [examples](reference/examples/Dropdown.svelte). | Enter or Space toggles the panel. Tab moves through native controls. Changing a choice leaves it open. Escape or the snippet's `close()` restores trigger focus; clicking or focusing outside dismisses it. The app owns draft and applied values. |
| `Dialog` | `title` and `bind:open` for focused tasks. Use `bind:element` for native access, `oncancel` to intercept Escape with `event.preventDefault()`, and `onclose` for cleanup. | Native modal focus management, Close and Escape. Keep it mounted; toggling `open` controls visibility. |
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
| `--ob-menu`, `--ob-menu-travel` | 160ms, 3px | Menu and center dialog entrance in the guide |
| `--ob-tab-time`, `--ob-drawer` | 190ms, 220ms | Sliding tab and drawer |
| `--ob-press-depth`, `--ob-choice-depth` | 2px, 1px | Crisp pressed controls and smaller checked controls |
| `--ob-backdrop-blur` | 2px | Modal backdrop in the guide |
| `--ob-meter-time` | 220ms | Change in meter fill |

Use `Slider` to change a setting and `Meter` to show a measurement. Both default to a 0–100 range. The reading updates immediately. If another change arrives mid-transition, the fill continues from its current width.

```svelte
<script lang="ts">
  import { Meter, Slider } from '@chrisjobando/obando-ui/svelte';
  let brightness = $state(65);
</script>

<Slider label="Brightness" unit="%" bind:value={brightness} />
<Meter label="Battery" unit="%" value={82} />
```

For a custom HTML meter, `style.css` includes `.ob-meter-fill`. Give the track a height, keep the fill mounted and change `--ob-meter-value` from 0 to 1. Provide a visible text equivalent and hide only the decorative track from assistive technology.

For busy buttons, bind `busy` to the same state as `FeedbackCaption` and provide a meaningful label for every phase (`idle`, `sending`, `sent`, `complete`, `failed`, `cancelled`). A check indicates actual success, not just the end of a timer. For a timed progress bar set `--ob-progress-time` to the expected duration; otherwise use the spinner. See **FeedbackCaption** in `guide.html` for a full local example.

## Match the guide in your app

**Upgrading from 0.6:** `style.css` now includes the appearance previously called Refined. Apps that used only the old Base styles will look different. The old `refined.css` import still resolves to the same styles; remove the extra import when migrating. The `ob-refined` wrapper is no longer required for controls. Keep it if you rely on its background and text colors. The `/refined` JavaScript exports still work.

**Momentum is on by default.** Set `data-ob-motion="off"` on `<html>` to disable Obando animations throughout the app, or on a wrapper to disable them only inside that region. Remove the attribute or set it to `"on"` to restore motion. A parent set to `"off"`, system reduced motion or forced colors takes precedence. Apply the setting inside each iframe separately.

```html
<html lang="en" data-ob-motion="off">
```

Change the attribute in place. Controls keep their values and focus, and selections, menu openings and status messages update immediately. Dragging still follows the pointer. Timers such as the undo deadline and tooltip delay are independent of animation. This setting does not turn off your app's own CSS or JavaScript animations.

For the guide's optional pointer effects, honeycomb background and selected-label motion, use the existing actions with the same stylesheet:

```svelte
<script lang="ts">
  import '@chrisjobando/obando-ui/style.css';
  import { refinedHybrid, selectionMotion } from '@chrisjobando/obando-ui/refined';
  import { Button, Select, TextField } from '@chrisjobando/obando-ui/svelte';
  let title = $state('The Last Orbit');
  let shelf = $state('next');
</script>

<div class="ob-honeycomb" use:refinedHybrid>
  <section class="ob-surface ob-stack">
    <TextField label="Series title" bind:value={title} />
    <Select label="Shelf" bind:value={shelf} {@attach selectionMotion}
      options={[{ label: 'Up next', value: 'next' }, { label: 'Reading', value: 'reading' }]} />
    <Button variant="secondary" onclick={() => title = 'The Last Orbit'}>Reset title</Button>
  </section>
</div>
```

The violet palette keeps Outfit headings and IBM Plex Sans body text. **Layered** gives `ob-surface` cards, menus, supported select popups, notices and dialogs a thin neutral border and a muted 1px edge. The drawer edge faces left. Only cards and dialogs (including drawers) carry 2% dither. Primary actions have crisp moving faces, secondary actions stay flat and fields sit inset. Selection stays visible after release.

`Switch`, `TabGroup` and `RadioGroup` animate changes from clicks, keyboard input and bound values without delaying selection. A second change during travel keeps the current position and velocity of the switch thumb or tab indicator. `Slider` stretches around the current reading; `Meter` follows the updated value. These behaviors need no additional component props or motion imports.

`ob-honeycomb` adds the optional fine grid. The `refinedHybrid` action adds scroll-only grid movement at 25% speed, gentle pointer pull, pointer-specific field focus and a single caret reveal on hover. Put the grid and action on the scrolling element or inside it, not on a wrapper around an independently scrolling child. Keyboard and invalid-field focus remain visible. Reduced motion makes the background scroll naturally and removes animated travel. For plain HTML call `const effects = refinedHybrid(wrapper)` once after mounting, then `effects.destroy()` on teardown. Do not layer the separate dot parallax on top.

For `img-src 'self'`, copy the exported `@chrisjobando/obando-ui/honeycomb.svg` to a same-origin static URL and set `--ob-honeycomb-image: url('/honeycomb.svg')` on the grid or an ancestor. Ensure your bundler does not inline the file. Without an override, the original embedded tile still works offline.

The `/refined` entry also exports `magneticPress`, `trackFieldFocus` and `caretReveal` as individual actions. Use these **instead of** the combined action when you need only one behavior. Each takes a host element and an optional enabled boolean and returns `update(enabled)` and `destroy()`.

On hover, `TextField` and `Textarea` show a decorative caret at the start of an empty field or at the visible end of its text, including wrapped lines. A placeholder is an example, not a value. Focusing the field removes the preview and leaves cursor placement to the browser.

`selectionMotion` is a separate attachment on a single `Select`, not its wrapper. It shifts the outgoing and incoming labels without delaying the underlying value change. Repeating the selected label does not interrupt a swap, and changes while hidden do not replay. Set `data-selection-effect="fade"` or `"off"` on the select to change that behavior. With plain HTML, call `const detach = selectionMotion(select)` after mounting and `detach?.()` on removal. Unsupported browsers keep the native picker.

For short display values, `valueMotion` blends the old and new text over `--ob-select` without replacing the control. Use a stable outer span and put the current text in its child. Numeric changes shift up or down; `undefined` disables the effect. The initial value renders immediately. If `display: none` hides the control during an update, it shows the latest value without replaying the change when it returns. Try the deck quantities, draft slots and Comic Desk unread badge in **Showcase**.

```svelte
<script lang="ts">
  import { valueMotion } from '@chrisjobando/obando-ui/refined';
  let { count }: { count: number } = $props();
</script>

<span class="ob-value" use:valueMotion={count}><span>{count}</span></span> unread
```

See `lab/ComponentReference.svelte` for the live `#reference` examples. Place `ob-cover` on a cover inside a selectable row for a subtle hover lift, and `ob-reveal` on newly mounted preview content. Use [TabGroup](reference/examples/TabGroup.svelte) for sliding tabs with keyboard navigation and linked panels. Use links instead when navigating to separate pages. Experimental studio settings are not package defaults.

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

For plain HTML, call `const layer = parallax(element)` on the mounted `.ob-dots` element and call `layer.destroy()` on teardown. Omit the action or turn Momentum off to keep the dots static. The 2% surface dither is a separate, stationary texture.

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

`check:pack` builds `dist` through `prepack`, creates `obando-ui.tgz` and checks the files inside it. To check an existing archive without rebuilding, run `pnpm verify:pack path/to/archive.tgz` from the same checkout. Start with `check:pack` after changing the library.

`test:guide` runs offline interactions and full-page axe scans of every component, every pattern and Foundations on light desktop and dark mobile, plus separate scans with the action menu, dropdown, combobox, filter menu, dialog and drawer open. It also runs the packed preview tests. On Linux, add `--with-deps` to the Playwright install command to install system dependencies.

Run `pnpm test:preview` for just the [local preview](#development-only-local-preview). An isolated, loopback-only fixture loads the packed library and checks app state, iframe hydration, viewport sizing, keyboard controls, themes, tool mounting and production exclusion. To exercise a specific archive without repacking, set `OBANDO_PREVIEW_ARCHIVE` to its path and run `pnpm exec playwright test preview.spec.ts`.

Run `test:visual` **on Windows** with Playwright's bundled Chromium, as in CI. It compares each example (overlays open) with checked-in light and dark screenshots at desktop and mobile widths. For an intentional change, run `pnpm test:visual --update-snapshots=changed`, review the changed PNGs under `reference/examples.spec.ts-snapshots`, then rerun without the update flag. Don't generate baselines on another OS.

To review a pull request without building locally, open its **Library CI** run in GitHub Actions. Under **Artifacts**, download **obando-ui-guide**, unzip it and open `guide.html` in a browser. The guide runs offline. The Chromium suite checks all component examples in that same file.

For browser failures, unzip the **playwright-report** artifact and run `pnpm exec playwright show-report path/to/extracted-folder`. Open the failing test for the axe rule and affected element or the expected, actual and diff images. When a baseline is missing, CI attaches the actual screenshot for review and still fails the test.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the guide source, local checks and how to report a problem. When updating the companion app, keep the package version, archive filename, starter dependency and lockfile in sync.

Maintainers: [release the archive and host the guide](docs/releasing.md).

## License

The original code and documentation are [MIT licensed](LICENSE). IBM Plex Sans and Outfit are licensed separately under the [SIL Open Font License 1.1](FONT-LICENSES.txt). Keep both font notices and their license terms when redistributing the fonts.
