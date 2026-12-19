# Release Obando UI and serve the reference

Both workflows run only for the public, non-fork `chrisjobando/obando-ui` repository. They stay inactive while the repository is private. The package keeps `private: true` to prevent registry publication even when the repository is public. Give consumers the versioned pnpm archive from a GitHub Release, not the GitHub source archive.

## Cut a release

Restrict creation of `v*` tags to trusted maintainers and prevent tag updates and deletion. A tag selects the workflow code as well as the package. Review the packed files and commit subjects for public distribution. Actions needs permission to create releases; no personal access token or registry credentials are needed.

1. Bump `version` in `package.json` and keep `private: true`. Merge the change into the default branch and wait for CI to pass.
2. Fetch the reviewed revision and inspect it. From a clean checkout, the following Bash commands target the tip of `main`:

   ```sh
   git fetch origin main --tags
   git switch --detach origin/main
   git log -1 --oneline
   tag="v$(node -p "require('./package.json').version")"
   echo "$tag"
   ```

3. When the revision and version are correct, create and push **only** that new tag:

   ```sh
   git tag -a "$tag" -m "Obando UI $tag"
   git push origin "refs/tags/$tag"
   ```

4. Watch **Actions > Package release**. The tag must be a stable `vX.Y.Z` without leading zeroes, match the package version and point to a first-parent commit of the default branch. Ordinary pushes, pull requests, prereleases and tag updates do not publish.

The read-only job packs once, verifies that exact archive, checks types and runs the built guide's Chromium tests. The separate release job checks the digest, repository visibility and live tag before creating the release. It does not check out or execute package code.

The release body and attached `CHANGELOG.md` list non-merge commit subjects and short hashes, including direct commits and work from merged branches. The range starts after the nearest earlier mainline tag matching this package's name and version. Without one, it includes the entire history. To preview it from a complete checkout at a local tag, run `node scripts/release-notes.mjs "$tag"`.

**Retries:** Rerun failed jobs after a transient error. Rerun all jobs if the one-day build artifact expired. A published release is left unchanged. If an upload left a draft, inspect its assets and tag before deliberately discarding that incomplete draft and retrying. For a code or version correction, use a new version and tag; never move a released tag.

## Verify and install the archive

With GitHub CLI authenticated, run this from the consuming app in Bash. Replace `0.2.1` with the released version.

```sh
version=0.2.1
archive="obando-ui-$version.tgz"
mkdir -p vendor
gh release download "v$version" --repo chrisjobando/obando-ui \
  --pattern "$archive" --pattern "$archive.sha256" --dir vendor
(cd vendor && sha256sum --check "$archive.sha256") && pnpm add "./vendor/$archive"
```

Stop on a mismatch. On macOS, use `shasum -a 256 --check` instead of `sha256sum --check`. Keep the archive, dependency and lockfile in sync.

## View the guide locally

This works without GitHub Pages. From the project root with Node 24 and pnpm 10.33.1:

```sh
pnpm install --frozen-lockfile
pnpm build
node scripts/serve-guide.mjs
```

Open <http://127.0.0.1:4173/>. The server binds only to IPv4 loopback and serves only `guide.html` at `/` and `/index.html`. Run `pnpm build` again in another terminal and refresh to see the latest bytes without restarting. Stop it with Ctrl+C. You can also open `guide.html` directly offline.

## Enable the public component reference

Publishing is opt-in: the workflow cannot make the repository public, create a Pages site or change its visibility. The guide embeds runnable examples, their source, fonts and notices. Review `guide.html` before making it public.

1. Once the upstream repository is public, have an administrator select **Settings > Pages > Build and deployment > Source > GitHub Actions**. Confirm the site is public and restrict the `github-pages` environment to `main`.
2. For the first deployment, choose **Actions > Component reference > Run workflow** and select `main`. Each subsequent push to `main` rebuilds and tests the reference. No tag, pull request or scheduled job deploys it.
3. Check **Actions > Component reference** for the site URL. Only `guide.html` is staged as `index.html`. Deployment requires the current `main` revision, the original public repository and a Pages API response with `public: true` and `build_type: workflow`. Missing or unreadable settings stop deployment.

To stop hosting, disable the workflow and have an administrator unpublish the site. Disabling the workflow alone does not remove an existing deployment.
