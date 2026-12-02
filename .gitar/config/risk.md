## Jira projects

- AX

## 1. Risk assessment

### High risk

An MR is **High** risk when it does any of the following:

- Breaks the public API of the npm package `deepl-node`: it removes or renames an exported
  class, function, method, parameter, option, field, type, enum value, constant or error class;
  changes a signature, a field type or a default value; or changes the behavior of an existing
  public method. The public API is everything that `src/index.ts` exports, which includes
  `src/deeplClient.ts`, `src/adminClient.ts`, `src/types.ts`, `src/errors.ts`,
  `src/glossaryEntries.ts` and `isFreeAccountAuthKey` in `src/utils.ts`.
- Changes how a public method maps an API response to its return value in `src/parsing.ts`
  in a way that removes, renames or retypes a field that callers read.
- Raises the minimum supported Node.js version: `engines` in `package.json`, or a newer
  `target` or `lib` in `tsconfig.json`.
- Changes how the library builds or sends requests: the server URL selection and the
  Free/Pro endpoint detection (`src/deeplClient.ts`, `src/adminClient.ts`,
  `isFreeAccountAuthKey` in `src/utils.ts`), the `Authorization` or `User-Agent` header,
  retries, backoff, timeouts, proxy handling or cancellation in `src/client.ts`, or the
  separate client for pre-signed upload and download URLs.
- Adds, removes or updates a runtime dependency in `dependencies` of `package.json`. It changes
  what users of the published package install.
- Changes what is published to npm: `name`, `files`, `main` or `types` in `package.json`, the
  build settings in `tsconfig.json`, the release config `.releaserc.mjs`, or the
  `publish to NPM` job in `.gitlab-ci.yml`.
- Adds an internal hostname, internal URL, chat channel or person's name to a file that does
  not already contain internal references. This repository is mirrored to a public GitHub
  repository.
- Changes `.auto-approve.yaml` or `renovate.json5`. They decide which merge requests
  bots approve or merge without a review.
- Cuts a release: it updates the version numbers in the files that `.bumpversion.toml` lists,
  or moves the `[Unreleased]` section of `CHANGELOG.md`.

### Medium risk

An MR is **Medium** risk when it does any of the following and nothing in the High list:

- Changes production logic under `src/**` in a backwards-compatible way, for example a new
  method, a new option or a new response field.
- Adds, removes or updates a dev dependency in `devDependencies` of `package.json`, changes
  `package-lock.json`, or changes `scripts` in `package.json`.
- Changes the lint, format or test setup: `.eslintrc.js`, `.prettierrc`, `.prettierignore`,
  `jest.config.js`, `jest.setup.js`, `tsconfig-eslint.json`.
- Changes `.gitlab-ci.yml` or `.github/workflows/**` outside the `publish to NPM` job, including
  a removed, skipped or weakened check.
- Removes, skips or weakens a test or assertion under `tests/**`.
- Changes more than 10 files or 400 lines under `src/**`.

## 2. Auto-approval criteria

None beyond the central policy.

## 3. Auto-apply criteria

Gitar must **not** apply changes on its own when:

- The change touches a public API file: `src/index.ts`, `src/types.ts`, `src/errors.ts`, or a
  public signature in `src/deeplClient.ts` or `src/adminClient.ts`.
- The change touches `src/client.ts`, `package.json`, `package-lock.json`, `tsconfig.json`,
  `.releaserc.mjs` or `.bumpversion.toml`.
- The change touches a released section of `CHANGELOG.md` (any section below
  `## [Unreleased]`).
