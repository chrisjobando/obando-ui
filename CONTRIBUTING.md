# Contributing to Obando UI

For a bug, [open an issue](https://github.com/chrisjobando/obando-ui/issues/new/choose) with the smallest example that reproduces it. A link to the affected page in the [guide](https://ui.chrisobando.dev/) is often enough. For a new component or a breaking change, describe the use case in an issue before implementing it.

## Make a change

1. Fork the repository, create a branch and [build the guide from source](README.md#build-from-source).
2. Edit [the library](src/lib/) or [the guide](reference/), not the generated `dist/` or `guide.html`. Keep the stylesheet usable without Svelte.
3. For a new component, export it from [index.ts](src/lib/index.ts), add a matching file in [reference/examples](reference/examples/) and register it with keyboard guidance in [catalog.ts](reference/catalog.ts). For a pattern, reuse a component example or add a self-contained example in [reference/patterns](reference/patterns/). List its components in the catalog to generate links in both directions. Use public package imports and unique IDs and landmark labels: two examples can share the page during a transition. The guide displays their actual source and remounts a demo when you return to it.
4. Run `pnpm build` after edits and reopen `guide.html`. For interaction changes, try the keyboard instructions, a narrow window and both themes. Add a focused regression case to [the guide tests](reference/guide.spec.ts) when behavior changes.

## Before opening a pull request

Run focused tests while developing, then run [`pnpm verify`](README.md#run-the-pull-request-checks) before handoff. Check focus immediately, wait for the relevant animation to finish before measuring final layout, and sample an intermediate frame when testing motion itself. Review missing and changed images on Windows; a local filename check is not a pixel comparison.

If you change a public export or a bundled asset, also [pack and install the archive](README.md#local-package-archive) in a consuming app such as [project-starter](https://github.com/chrisjobando/project-starter).

Keep the pull request focused. Describe what changed, how you checked it and any compatibility impact. Include a screenshot for visible changes. Leave generated archives and build output out of the commit.
