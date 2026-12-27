# Obando UI

## Playground

When the user asks to playground, try or compare something visually:

- Put the experiment in `playground/Playground.local.svelte`. If it doesn't exist, copy `playground/Template.svelte` to that path first. Name any helper files `playground/<name>.local.<ext>`.
- `*.local.*` files in `playground/` are git-ignored. Never commit them, force-add them or move experiment code into committed files.
- Leave the committed playground files unchanged unless the user asks to change the playground itself: `Template.svelte`, `Frame.svelte`, `Host.svelte`, `client.ts`, `stage.ts`, `index.html` and `stage.html`.
- `Host.svelte` wraps the page in the library's `PreviewShell` and loads `stage.html` in an iframe. Dark mode, Motion, Slow motion and Replay live in its Demo tools row and apply to the whole stage.
- Import components from `../src/lib/index.js` so library edits reload live. Run `pnpm dev` and share http://127.0.0.1:4187/playground/.
- The stage loads `reference/reference.css`. Don't reuse its global class names in experiments, such as `quiet`, `live`, `strip`, `play`, `example`, `heading` or `description`.
- Build every control from library components. Hand-build markup only when it is the thing being compared, such as a proposed component.
- Whenever you hand-build a control for the playground, offer to add it to the design system as a new component. Say what it would be and what it would replace.
- After the user approves a direction, implement it in the library. Delete the local experiment only when the user retires it.
