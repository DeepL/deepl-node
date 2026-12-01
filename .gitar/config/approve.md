# Auto-approval policy for deepl-node

This repository adopts the global policy. It removes no allowed class and adds the deny rules below.

As a review-by-risk pilot repository (`P-1`), it is rated against `.gitar/config/risk.md`.

## Deny rules

Leave the merge request for human review when it:

- updates a dependency in `package.json` or `package-lock.json`. Updates to runtime
  dependencies change what users of the published package install, so they always wait for a
  human. Renovate labels its non-major dev dependency MRs `automerge`, and a bot approves and
  merges them;
- changes `.auto-approve.yaml` or `renovate.json5`;
- cuts a release: it updates the version numbers in the files that `.bumpversion.toml` lists,
  or moves the `[Unreleased]` section of `CHANGELOG.md`.
