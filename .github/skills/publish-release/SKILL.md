---
name: publish-release
description: >-
  Prepare, publish or verify a stable Obando UI release from its merged
  revision. Use for "/publish-release vX.Y.Z", "release vX.Y.Z",
  "publish once main is green", "is the guide live yet?" or
  "verify the release archive". Not for
  upgrading a consuming app, deploying unrelated apps or merging a PR.
---

# Publish an Obando UI release

1. Separate **status**, **prepare**, and **publish**. A status question is
   read-only. Preparing a version or merging a PR is not permission to tag.
   Require explicit publication authorization and an unambiguous version.
   Verify GitHub identity, fetch/push destinations and the public, non-fork
   `chrisjobando/obando-ui` repository. Require authenticated `gh`, Git and
   the tools specified in the [README](../../../README.md).
2. Read the [release procedure](../../../docs/releasing.md) and current
   [Library CI](../../workflows/ci.yml), [Component reference](../../workflows/guide.yml)
   and [Package release](../../workflows/release.yml) workflows. They serve
   different purposes. A green PR, a deployed guide and a downloadable
   package are three distinct outcomes.
3. For preparation, check `package.json` and archive examples, preserve
   `private: true`, review the release delta and run the README's PR checks.
   Rebuild the package before checking the guide. Keep visual baselines on
   the prescribed platform. Do not update snapshots to mask failures.
   Stop before committing, merging or publishing unless separately authorized.
4. Before publication, fetch the default branch and tags. Pin the intended
   merge SHA and verify first-parent membership, reviewed contents, version
   `X.Y.Z` and a clean checkout. If a fix superseded an earlier merge,
   release the approved corrected revision only. Don't silently substitute
   a later tip. Verify successful **push** runs for both Library CI and
   Component reference on that exact commit, not the PR head. Missing,
   pending or failed runs block publication.
5. Check local and remote `refs/tags/vX.Y.Z`, the peeled commit and all
   matching releases, including drafts. Stop on mismatches. If already
   published, verify it instead of publishing again. For an existing matching
   tag, inspect its workflow before considering recovery; never force, move
   or recreate the tag. For an authorized new release only:

   ```powershell
   git tag -a $tag $verifiedSha -m "Obando UI $tag" &&
     node .\scripts\release-notes.mjs $tag
   ```

   Inspect the generated notes and confirm the tag resolves to the reviewed
   revision before `git push origin "refs/tags/$tag"`. Push only that tag.
   Re-read the remote on uncertain results. Let Package release publish;
   do not race it with a manual release.
6. Verify the successful workflow matches both tag and SHA. Read the public
   release URL and assets. Download `obando-ui-X.Y.Z.tgz`, its `.sha256`
   and `CHANGELOG.md` into a fresh session directory. Verify checksum,
   filename, release digest when available and packaged name/version.
   On failure, inspect the failed job, preserve the verified artifact
   identity and use the documented retry policy. Never overwrite assets
   or replace failed build output with an unverified local archive.
7. For website status, check the Pages deployment and the actual version
   served at the configured custom domain. Report the guide and package
   separately, including links and blockers. If waiting for an authorized
   deferred step, retain the exact SHA and gate in a supported follow-up;
   do not claim a schedule exists unless verified. Hand the release URL and
   digest to consumer sessions only when requested. Do not edit other repos.
