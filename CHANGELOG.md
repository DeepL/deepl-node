# Changelog
All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]
### Fixed
- `GlossaryEntries` accepts source terms such as `constructor` or `toString`. They
  were reported as duplicates, so a glossary with such a term could not be created
  from TSV, and its entries could not be retrieved.

## [2.2.0] - 2026-12-23
### Added
- `translationMemoryIds` and `customInstructions` document translation options
  for `translateDocument()` and `translateDocumentUpload()`: several translation
  memories, sent as one comma-separated field, and custom instructions, sent as
  one field holding a JSON array. `translationMemoryThreshold` now also works
  with a non-empty `translationMemoryIds` instead of `translationMemory`.

## [2.1.0] - 2026-12-11
### Added
- Admin API: `getLanguagePairUsageAnalytics(startDate, endDate, groupBy?,
  aggregateBy?, page?)` retrieves usage statistics per language pair. Added
  `LanguagePairUsageReport`, `LanguagePairUsage` and `LanguagePairUsageGroupBy`
  types; each entry's usage is an `AdminUsageBreakdown`.
- `customizations` text translation option (`TranslationCustomizations`): the
  glossaries, style rule, custom instructions, translation memories (several,
  as `TranslationMemoryCustomization` entries with an optional threshold) and
  example documents to use, plus `onNoMatch` (type `OnNoMatch`: `'fail'` or
  `'skip'`) to decide what happens when a glossary has no dictionary for the
  language pair. Sent as the `customizations` object of the request.
- `TextResult.customizations` (`TextResultCustomizations`): the glossaries
  applied to the text, the skipped translation memories
  (`SkippedTranslationMemory`) and whether the translation memory search was
  capped.
- `CustomizationsConflictError`, an `ArgumentError` thrown by `translateText()`
  before any request when `customizations` is combined with `glossary`,
  `glossaryIds`, `styleRule`, `styleProfile`, `translationMemory`,
  `translationMemoryThreshold` or `customInstructions`.
- Example documents: `listExampleDocuments()`, `getExampleDocument()`,
  `deleteExampleDocument()`, `createExampleDocumentImport()`,
  `uploadExampleDocumentFile()`, `importExampleDocumentFromFilepath()`,
  `getExampleDocumentJob()` and `waitUntilExampleDocumentJobDone()`, with the
  types `ExampleDocumentInfo`, `ExampleDocumentImport`, `ExampleDocumentJob`,
  `ExampleDocumentJobResult`, `ExampleDocumentJobStatus`,
  `CreateExampleDocumentImportOptions` and `ImportExampleDocumentOptions`, and
  the error `ExampleDocumentJobError`.
- `customizations.exampleDocumentIds` also accepts `ExampleDocumentInfo` objects.
- `showTranslationMemoryMatches` text translation option, sent as
  `show_translation_memory_matches`, and
  `TextResultCustomizations.translationMemoryMatches`: the translation memory
  segments used in each translation (`TranslationMemoryMatch`), with the parts
  of the translated text they cover (`TextRange`, in Unicode code points).

### Deprecated
- The text translation options `glossary`, `glossaryIds`, `styleRule`,
  `translationMemory`, `translationMemoryThreshold` and `customInstructions`: use
  `customizations` instead. They keep working unchanged and will be removed in the
  next major version. The document translation options are not deprecated.

## [2.0.1] - 2026-12-07
### Fixed
- The package metadata and the README link to the DeepL GitHub organization,
  `github.com/DeepL`, instead of the former `github.com/DeepLcom`.

## [2.0.0] - 2026-11-24
Upgrading from 1.x: see [upgrading_to_v2.md](upgrading_to_v2.md) for every breaking change
with before and after code.

### Added
- `TranslationMemoryJobError`, thrown by `importTranslationMemoryFromFilepath()`
  and `exportTranslationMemoryToFilepath()`. It extends `DeepLError`, holds the
  cause in `error`, the job ID in `jobId` once the job was created and the last
  job status the helper fetched in `job`, and copies
  `httpStatusCode` and `shouldRetry` from a `DeepLError` cause.
- Cancellation: every `DeepLClient` and `DeepLAdminClient` method that sends a
  request accepts `signal?: AbortSignal`, through its options object or, for
  methods that had none, a new trailing `options` argument of the new type
  `RequestOptions` (which `BaseRequestOptions`, `WaitOptions`,
  `TranslationMemorySegmentsOptions` and `GetLanguagesForResourceOptions` now
  extend). Aborting cancels the request in flight, the download of a response
  body (an error response's included), pending retries and the wait between
  status checks of `translateDocument()`,
  `translateDocumentWaitUntilDone()`, `waitUntilTranslationMemoryJobDone()` and
  the translation memory file helpers. The promise rejects with the signal's
  abort reason, unwrapped: not a `DeepLError`, and `translateDocument()` does
  not wrap it in a `DocumentTranslationError`. Code that relies on every
  rejection being a `DeepLError` must check `signal.aborted` first when it
  passes a signal.

### Changed
- **Breaking:** methods that create a resource are retried only when the
  request was not sent (HTTP 429, DNS failures, refused connections,
  unreachable hosts or networks, and timeouts or resets while connecting, TLS
  handshake included), as `DeepLAdminClient.createDeveloperKey()` already was,
  except for the TLS handshake: `translateDocument()`,
  `translateDocumentUpload()`, the glossary, spoken terms, style rule, custom
  instruction and style profile creates, `createTranslationMemoryImport()`,
  `createTranslationMemoryExport()` and the translation memory file helpers.
  A 5xx response or a connection reset after the request was sent is no
  longer retried for them, and the error's `shouldRetry` is false for a 5xx,
  as the API may have created the resource. Check for the resource before creating it again.
- **Breaking:** a response body that is cut off mid-read now fails with a
  `ConnectionError` whose `shouldRetry` is true, and is retried like a reset
  connection, except for the creates above. Before, it was never retried and
  `shouldRetry` was false. Code that retried such errors itself can rely on
  the library's retries.
- **Breaking:** `Usage.anyLimitReached()` is replaced by `Usage.anyCharacterLimitReached()`,
  which returns true if the account's character limit (`character`) or this
  API key's character limit (`apiKeyCharacter`) is reached. An absent detail
  counts as not reached; the speech minutes are not included. Rename calls to
  `anyCharacterLimitReached()`; if you only want the account limit, call
  `usage.character?.limitReached()`.
- **Breaking:** `DocumentStatus.status` is typed `DocumentStatusCode | (string & {})` and
  `TranslationMemoryJobResult.status` `TranslationMemoryJobStatus | (string & {})`,
  so a status the library does not know yet is visible in the type. Exhaustive
  `switch` statements over these fields need a `default` branch.
- **Breaking:** `DocumentStatus.documentId` is a required `string`. When the status response
  has no document ID, it is the ID of the handle passed to
  `translateDocumentGetStatus()`. Remove `undefined` checks.
- **Breaking:** `TranslationMemoryJob.creationTime`, `updatedTime`, `done()` and `ok()` are
  required. The library always set them; a missing timestamp is an invalid
  `Date`. Code that builds `TranslationMemoryJob` objects itself must set them,
  and `job.done?.()` can become `job.done()`.
- **Breaking:** `translateDocument()` and `translateDocumentUpload()` reject with an
  `ArgumentError` before any request when the input file path does not exist
  (was a `DocumentTranslationError`, or the Node error for
  `translateDocumentUpload()`). An existing input file that cannot be read
  (e.g. `EACCES`, `EISDIR`) still rejects with a `DocumentTranslationError`
  from `translateDocument()` and the Node error from
  `translateDocumentUpload()`. `translateDocument()` rejects with a
  `DocumentTranslationError` for an existing output file or a missing or
  unwritable output directory (was the Node error); the Node error is in
  `error`. Catch `ArgumentError` and `DocumentTranslationError` instead of
  checking `error.code`.
- **Breaking:** `importTranslationMemoryFromFilepath()` rejects with an
  `ArgumentError` for a missing input file (was the Node error `ENOENT`), and
  with the new `TranslationMemoryJobError` for every other failure: other read
  failures (was the Node error, e.g. `EISDIR`), a `Buffer` or stream without
  `fileName` or `displayName` (was `ArgumentError`) and failures of the job
  creation, upload and wait (were the `DeepLError` or its subclass).
  `exportTranslationMemoryToFilepath()` rejects with a
  `TranslationMemoryJobError` for every failure, including an existing output
  file, a missing or unwritable output directory and local write failures
  (were the Node error). The cause is in `error`; catch
  `TranslationMemoryJobError` instead of the `DeepLError` subclasses and read
  `error.error` for the cause. `downloadTranslationMemoryExport()` still rejects with the Node error (e.g.
  `EEXIST`) for an existing or uncreatable output file and write failures.
- **Breaking:** `translateText()`, `createGlossary()`, `createMultilingualGlossary()`,
  `createMultilingualGlossaryFromCsv()`, `updateMultilingualGlossaryName()`,
  `updateMultilingualGlossaryDictionary()`,
  `updateMultilingualGlossaryDictionaryFromCsv()`, `rephraseText()` and
  `correctText()` send a JSON request body instead of a form-encoded one, as the
  other glossary, style rule and translation memory methods already do. `text`,
  `glossary_ids`, `custom_instructions` and the tag lists are sent as JSON
  arrays, booleans and numbers keep their JSON types, and the v3 glossary
  `dictionaries` are a JSON array of objects. Document upload stays multipart.
  Proxies and test doubles that read these request bodies must parse JSON.
- **Breaking:** `RequestParameters`, the type of `extraBodyParameters`, is
  `Record<string, unknown>` (was `Record<string, string>`). In JSON bodies each
  value keeps its JSON type, so booleans, numbers and arrays can be passed
  (`{ show_billed_characters: false }`). In the multipart document upload,
  strings are sent as given, arrays comma-joined, booleans as `true`/`false`,
  numbers via `String()` and other objects as JSON. The API does not convert strings, so a
  string for a field it types as a boolean, number or array is now rejected,
  e.g. `{ outline_detection: '0' }`: pass `false` or use the matching option.
  `extraBodyParameters: { outline_detection: '0' }` still compiles but fails at
  runtime with HTTP 400 "Value for 'outline_detection' not supported"; write
  `extraBodyParameters: { outline_detection: false }`.
  Objects typed as `Record<string, string>` still compile as extra body
  parameters; only code that reads values from a `RequestParameters` as strings
  needs a cast or check.
- **Breaking:** `StyleRuleInfo.configuredRules` is the `configured_rules` map as the API
  returns it (`Record<string, Record<string, string>>`, snake_case category
  and rule names), the same shape `createStyleRule()` and
  `updateStyleRuleConfiguredRules()` take. Categories the library did not know
  are no longer dropped. Replace the camelCase category properties with the
  API's names, e.g. `configuredRules.datesAndTimes` with
  `configuredRules.dates_and_times` and `configuredRules.styleAndTone` with
  `configuredRules.style_and_tone`.
- **Breaking:** `rephraseText()` takes a `RephraseTextOptions` object as its third argument
  and has no fourth argument. Pass `{ writingStyle, tone }` instead of the
  writing style and tone as the third and fourth arguments. JavaScript callers
  that still pass the writing style or tone positionally get no error: the
  value is ignored and the text is rephrased without it.
- **Breaking:** Node.js 18 or later is required (`engines.node` is `>=18`, was `>=14.17`),
  and the package is compiled to ES2022. Upgrade Node.js to 18 or later before
  upgrading the package.
- **Breaking:** `@types/node` is no longer a runtime dependency, so installing the package
  no longer adds it to your project. TypeScript projects that relied on it
  being installed transitively add `@types/node` to their own
  `devDependencies`.
- **Breaking:** argument checks throw `ArgumentError` (a `DeepLError`
  subclass) instead of a plain `DeepLError`: an empty auth key in the
  `DeepLClient` constructor; empty texts, empty language codes, `glossary`
  with `glossaryIds`, more than 5 `glossaryIds`, a glossary, style rule, style
  profile or translation memory option without ID, `translationMemoryThreshold`
  without `translationMemory` or outside 0 to 100, a document glossary without
  `sourceLang` and a non-path document input without `filename` in
  `translateText()`, `translateDocument()`, `translateDocumentUpload()`,
  `rephraseText()` and `correctText()`; an empty name or entries in
  `createGlossary()` and `createGlossaryWithCsv()`; an empty or control
  character glossary or spoken term; an empty translation memory ID.
  `deleteMultilingualGlossary()` throws `ArgumentError` for an empty or missing
  glossary ID (was a plain `Error`, or a `TypeError` for `null`). Code that
  checks `error.constructor === DeepLError` must also accept `ArgumentError`.
- **Breaking:** the multilingual glossary methods that take a glossary
  (`getMultilingualGlossaryDictionaryEntries()`,
  `deleteMultilingualGlossaryDictionary()`,
  `replaceMultilingualGlossaryDictionary()`,
  `replaceMultilingualGlossaryDictionaryFromCsv()`,
  `updateMultilingualGlossary()`, `updateMultilingualGlossaryName()`,
  `updateMultilingualGlossaryDictionary()` and
  `updateMultilingualGlossaryDictionaryFromCsv()`) throw `ArgumentError` before
  any request for an empty glossary ID or a `MultilingualGlossaryInfo` without
  one. Before, all but `updateMultilingualGlossary()` sent a request to
  `/v3/glossaries/undefined` for a `MultilingualGlossaryInfo` without ID (HTTP
  400 from the API), and `updateMultilingualGlossaryName()` sent one to
  `/v3/glossaries/` for an empty ID (HTTP 404); the others already threw
  `ArgumentError` for an empty ID. `createMultilingualGlossary()` throws
  `ArgumentError` for an empty dictionary list, and it,
  `replaceMultilingualGlossaryDictionary()`,
  `updateMultilingualGlossaryDictionary()` and `updateMultilingualGlossary()`
  throw `ArgumentError` for a dictionary without entries. Catch `ArgumentError`
  where you handled the API's 400 or 404 for these calls.
- **Breaking:** `translateDocumentGetStatus()` and
  `translateDocumentWaitUntilDone()` throw a `DeepLError` for HTTP 503 (was
  `DocumentNotReadyError`). Only `translateDocumentDownload()` throws
  `DocumentNotReadyError`. Check `httpStatusCode === 503` or `shouldRetry`
  instead.
- **Breaking:** `downloadTranslationMemoryExport()` throws a plain `DeepLError`
  with `httpStatusCode` for an error response from the pre-signed download URL,
  as `uploadTranslationMemoryFile()` does (was mapped like a DeepL API response:
  `AuthorizationError` for 403, `NotFoundError` for 404, `QuotaExceededError`
  for 456, `DocumentNotReadyError` for 503). It throws a `DeepLError` instead
  of an `ArgumentError` for a job without download URL, as the job state comes
  from the API. Check `httpStatusCode` instead of the `DeepLError` subclass.
- **Breaking:** `DeepLClient` and `DeepLAdminClient` constructors throw an `ArgumentError`
  when `serverUrl` is not an absolute `http` or `https` URL, for example
  `'api.deepl.com'` or `'ftp://x'`, instead of failing on the first request.
  Pass an absolute URL such as `'https://api.deepl.com'`.
- **Breaking:** `DeepLClient` and `DeepLAdminClient` constructors throw an
  `ArgumentError` when the `proxy` option is a URL string that is not `http` or
  `https` with a host, for example `'proxy.example.com:3128'` or
  `'socks5://127.0.0.1:1080'`. Before, any parsable string was accepted and its
  scheme was used as a plain HTTP proxy. The error message no longer contains
  the proxy URL. Use an `http://` or `https://` URL, or a `ProxyConfig`.
- `createTranslationMemoryExport()` and `exportTranslationMemoryToFilepath()`
  send the export request without a `Content-Type` header, as it has no body
  (was `application/x-www-form-urlencoded`).
- **Breaking:** a `null` value in `extraBodyParameters` was sent as the string
  `"null"` in form-encoded bodies; it is now sent as JSON `null` by the methods
  that switched to JSON bodies and removes the parameter in the document
  upload. Pass `undefined` to leave a parameter out.
- **Breaking:** `CustomInstruction.id` is now `string` instead of
  `string | undefined`. `CustomInstruction` is only returned by the API, which
  always sets it; code that builds `CustomInstruction` objects must set `id`.
- **Breaking:** `rephraseText()` and `correctText()` throw an `ArgumentError`
  for an empty `targetLang` instead of sending the request without a target
  language; pass `null` or omit `targetLang` to keep the language of the input
  text.
- **Breaking:** `createStyleProfile()` and `updateStyleProfile()` send the
  `translationMemoryIds` elements as given, like `glossaryIds` and
  `styleRuleIds`, instead of throwing a `DeepLError` before the request for an
  empty ID or a `TranslationMemoryInfo` without ID; the API now rejects invalid
  IDs, e.g. an empty ID with HTTP 400. A `catch` of `DeepLError` still catches
  it; the error now comes from the API, after the request. Pass valid
  translation memory IDs.
- **Breaking:** `translateText()`, `translateDocument()` and
  `translateDocumentUpload()` throw an `ArgumentError` for a `null`
  `glossaryIds` element, and `getTranslationMemory()`,
  `listTranslationMemorySegments()`, `deleteTranslationMemory()` and
  `createTranslationMemoryExport()` for a `null` translation memory, without
  sending a request. They threw a `TypeError` before.
  `exportTranslationMemoryToFilepath()` rejects with a
  `TranslationMemoryJobError` whose `error` is the `ArgumentError`. Catch
  `ArgumentError` instead of `TypeError`.
- **Breaking:** `createMultilingualGlossary()`, `updateMultilingualGlossary()`,
  `updateMultilingualGlossaryDictionary()` and
  `replaceMultilingualGlossaryDictionary()` throw an `ArgumentError` for a
  dictionary with an empty `sourceLangCode` or `targetLangCode`;
  `createSpokenTerms()`, `updateSpokenTerms()` and `replaceSpokenTermsList()`
  for a term list with an empty `lang`; `getSpokenTermsEntries()` and
  `deleteSpokenTermsList()` for an empty `lang`. `createStyleRule()` throws an
  `ArgumentError` for a custom instruction with an empty `source_language`, and
  `createStyleRuleCustomInstruction()` and `updateStyleRuleCustomInstruction()`
  for an empty `sourceLanguage`; these two leave out a `null` `sourceLanguage`
  instead of sending JSON `null`. No request is sent; the API rejected these
  values with a `DeepLError` before. Catch `ArgumentError` where you handled
  that `DeepLError`.
- `translateText()`, `translateDocument()` and `translateDocumentUpload()`
  treat an `undefined` `sourceLang` like `null`: the source language is
  auto-detected. They threw a `DeepLError` before.
- **Breaking:** `DeepLAdminClient.createDeveloperKey()` is now also retried
  after a timeout or connection reset during the TLS handshake, inside a proxy's
  CONNECT tunnel too, before the request is written; a reset after the handshake
  is still not retried. It rejected at once with a `ConnectionError` whose
  `shouldRetry` was false before; now that error comes after `maxRetries`
  retries and has `shouldRetry` true. The other methods that create a resource
  behave the same from this release on. Code that retries `createDeveloperKey()`
  itself after such an error now sees the library's retries first.
- **Breaking:** the library no longer checks argument types by hand; the
  TypeScript types are the contract. A `null`, `undefined` or non-string key in
  the `DeepLClient` and `DeepLAdminClient` constructors, text in
  `translateText()`, `rephraseText()` and `correctText()`, language code,
  glossary name in `createGlossary()` and `createGlossaryWithCsv()`, or glossary
  or spoken term, a `DeveloperKey` whose `keyId` is not a string in
  `deactivateDeveloperKey()`, `renameDeveloperKey()` and
  `setDeveloperKeyUsageLimits()`, and a date that is neither a `Date` nor a
  string in `getUsageAnalytics()` and `getCustomTagUsageAnalytics()`: in
  1.29.0 these threw a plain `DeepLError` (`DeepLClient` constructor, texts,
  language codes, glossary names and terms) or an `ArgumentError`
  (`DeepLAdminClient` constructor, developer key methods, usage analytics
  dates). It now throws JavaScript's own `TypeError`, or, for a value without
  `length` such as a number, is sent as given. Empty values and invalid dates still throw
  `ArgumentError`. Code that catches `ArgumentError` for such values must pass
  values of the declared types.
- **Breaking:** a non-2xx answer of the `proxy` to the CONNECT request, for
  example HTTP 407 (Proxy Authentication Required) or 502, now throws a
  `ConnectionError` with `shouldRetry` false and no `httpStatusCode`, and is
  never retried. Before, it was handled as an API response: a `DeepLError`
  subclass for the proxy's status (for example `NotFoundError` for 404) with
  that status in `httpStatusCode`, retried for 429 and 5xx. Code that checks
  `httpStatusCode` 407 for proxy authentication must check for a
  `ConnectionError` instead; its message contains the proxy's status.

### Removed
- **Breaking:** `checkStatusCode()` is no longer exported from the package root. It is
  internal and has no replacement.
- **Breaking:** The internal response types `MultilingualGlossaryDictionaryEntriesApiResponse`,
  `MultilingualGlossaryDictionaryApiResponse`, `ListMultilingualGlossaryApiResponse`,
  `StyleRuleInfoApiResponse`, `ListStyleRuleApiResponse`,
  `TranslationMemoryInfoApiResponse`, `ListTranslationMemoryApiResponse`,
  `TranslationMemorySegmentsApiResponse`, `TranslationMemoryImportApiResponse`,
  `TranslationMemoryExportApiResponse`, `TranslationMemoryJobApiResponse` and
  `LanguageResourceApiResponse` are no longer exported. Use the parsed types
  the methods return (`MultilingualGlossaryInfo`, `StyleRuleInfo`,
  `TranslationMemoryInfo`, `TranslationMemoryJob`, `LanguageResource`, ...).
- **Breaking:** the deprecated `GlossaryNotFoundError`. Glossary requests that
  answer HTTP 404, and `getMultilingualGlossaryDictionaryEntries()` when the
  dictionary is missing, throw `NotFoundError`, which it extended. Replace
  `GlossaryNotFoundError` with `NotFoundError`.
- **Breaking:** `Usage.document` and `Usage.teamDocument`. The API no longer returns
  document usage; remove reads of these fields. A response that still
  contains the `document_*` fields parses and the fields are ignored.
- **Breaking:** The `'downloaded'` member of `TranslationMemoryJobStatus`. The API does not
  report it for translation memory jobs; only `'completed'` counts as done in
  `done()` and `waitUntilTranslationMemoryJobDone()`. Compare with
  `'completed'` instead.
- **Breaking:** The `ConfiguredRules` type. Use `Record<string, Record<string, string>>`
  (or `StyleRuleInfo['configuredRules']`) instead.
- **Breaking:** The `Translator` class and the `TranslatorOptions` type. `DeepLClient` no
  longer extends `Translator` and now holds all of its methods with the same
  signatures and behaviour. Replace `new deepl.Translator(authKey, options)`
  with `new deepl.DeepLClient(authKey, options)`, `TranslatorOptions` with
  `DeepLClientOptions`, and `instanceof Translator` checks or `Translator`
  type annotations with `DeepLClient`.
- **Breaking:** `createMultilingualGlossaryWithCsv()`,
  `replaceMultilingualGlossaryDictionaryWithCsv()` and
  `updateMultilingualGlossaryDictionaryWithCsv()`: use
  `createMultilingualGlossaryFromCsv()`,
  `replaceMultilingualGlossaryDictionaryFromCsv()` and
  `updateMultilingualGlossaryDictionaryFromCsv()`, which take the same arguments.
- **Breaking:** The object forms of `createStyleRule(styleRule)`,
  `createStyleRuleCustomInstruction(styleRule, instruction)` and
  `updateStyleRuleCustomInstruction(styleRule, instructionId, instruction)`, and
  the `CreateStyleRuleRequestBody` type: pass the name, language, configured
  rules and custom instructions, or the label, prompt and source language, as
  separate arguments.
- **Breaking:** The `__path` option of `TranslateTextOptions`: `translateText()` always sends
  its request to `/v2/translate`.
- **Breaking:** The `'on'` and `'default'` values of `SentenceSplittingMode`: use `'1'`.
  Any other string is still sent unchanged, so these values now reach the API
  as given. `splitSentences: 'on'` still compiles but fails at runtime with
  HTTP 400 "Value for 'split_sentences' not supported"; write
  `splitSentences: '1'`.
- **Breaking:** `uploadDocument()`, `getDocumentStatus()` and `downloadDocument()`: use
  `translateDocumentUpload()`, `translateDocumentGetStatus()` and
  `translateDocumentDownload()`, which behave the same.
  `isDocumentTranslationComplete(handle)`: use
  `translateDocumentWaitUntilDone(handle)`, which resolves with the
  `DocumentStatus` instead of `{ handle, status }`.
- **Breaking:** Document minification: the `enableDocumentMinification` option of
  `DocumentTranslateOptions`, and `DocumentMinificationError` and
  `DocumentDeminificationError`. Remove the option; the DeepL API accepts
  larger documents, see the usage limits.
- **Breaking:** The `extraRequestParameters` option of `BaseRequestOptions` and every options
  type: rename it to `extraBodyParameters`, which behaves the same.
- **Breaking:** `isTranslationMemoryJobComplete()`: use `waitUntilTranslationMemoryJobDone()`,
  which takes the same arguments.
- **Breaking:** the modules `dist/translator`, `dist/documentMinifier` and
  `dist/fsHelper` no longer exist, so deep imports such as
  `deepl-node/dist/translator` fail. Import from the package root.
- **Breaking:** The package no longer depends on `adm-zip`. Projects that use
  `adm-zip` themselves add it to their own `dependencies`.
- **Breaking:** The package no longer depends on `form-data`: document uploads use the
  `FormData` and `Blob` globals of Node.js 18 and send the same multipart
  fields, filename and content type. No code change is needed.
  Projects that use `form-data` themselves add it to their own `dependencies`.

### Fixed
- `translateText()`, `translateDocument()` and `translateDocumentUpload()`
  treat a `null` `glossary`, `glossaryIds`, `styleRule`, `styleProfile` or
  `translationMemory` option as unset, like `undefined`: the request is sent
  without it. They threw a `TypeError` before.
- Requests through a `proxy` that accepts the connection but does not answer
  the CONNECT request, or closes the connection before answering, fail after
  the attempt's timeout (`minTimeout`) with a `ConnectionError` (`error.code`
  `ECONNABORTED`) and are retried like other timeouts. They never settled
  before.

## [1.29.0] - 2026-11-02
TL;DR: new APIs in this release: the Admin API, spoken terms, style profiles and text correction.
Translation memories, style rules and multilingual glossaries gained many options and fixes.
Read Changed and Deprecated before upgrading; no public API is removed in this release.

### Added
- `DocumentTranslationError` copies `httpStatusCode` and `shouldRetry` from its
  cause when the cause is a `DeepLError`.
- Added `waitUntilTranslationMemoryJobDone()`, which replaces
  `isTranslationMemoryJobComplete()`. It accepts the job as an ID or a
  `TranslationMemoryJob`, and `WaitOptions` or the timeout in milliseconds, and
  rejects with the job's error message if the job fails or expires.
  `getTranslationMemoryJob()` also accepts a `TranslationMemoryJob`.
- Added `result`, `status`, `done()` and `ok()` to `TranslationMemoryJob`:
  the single entry of `results`, its status, whether the job completed, and
  whether it has not failed or expired. `done()` and `ok()` are optional members
  of the type, so objects built without them still compile; `done()` is also true
  for the deprecated `'downloaded'` status.
- Added the `CreateTranslationMemoryImportOptions` and
  `ImportTranslationMemoryOptions` types, with `extraBodyParameters` merged last
  into the import request body.
- `importTranslationMemoryFromFilepath()` accepts a `Buffer` or `ReadStream`, with
  the new `fileName` option (or `displayName`) as the file name.
- `isTranslationMemoryJobComplete()` also accepts `WaitOptions`.
- The style rule methods `getStyleRule()`, `updateStyleRuleName()`,
  `updateStyleRuleConfiguredRules()`, `deleteStyleRule()` and the four custom
  instruction methods accept the style rule as an ID or a `StyleRuleInfo`
  object. `getStyleRuleCustomInstruction()`, `updateStyleRuleCustomInstruction()`
  and `deleteStyleRuleCustomInstruction()` accept the custom instruction as an
  ID or a `CustomInstruction` object.
- Added an optional last `options` argument with `extraBodyParameters` to
  `createStyleRule()`, `updateStyleRuleName()`, `updateStyleRuleConfiguredRules()`,
  `createStyleRuleCustomInstruction()` and `updateStyleRuleCustomInstruction()`
  (types `CreateStyleRuleOptions`, `UpdateStyleRuleNameOptions`,
  `UpdateStyleRuleConfiguredRulesOptions`, `CreateStyleRuleCustomInstructionOptions`
  and `UpdateStyleRuleCustomInstructionOptions`).
- Added `translateDocumentUpload()`, `translateDocumentGetStatus()` and
  `translateDocumentDownload()`, which replace `uploadDocument()`,
  `getDocumentStatus()` and `downloadDocument()` and behave the same.
- Added `documentId` to `DocumentStatus`, parsed from `document_id`; `undefined`
  when the response does not contain it.
- Added the `timeoutMs` option to `DocumentTranslateOptions`: the maximum time
  `translateDocument()` waits for the translation between upload and download.
  When it expires, `translateDocument()` rejects with a `DocumentTranslationError`.
- Added the `WaitOptions` type with `timeoutMs`.
- Added `tagHandlingVersion` to `TextResult`: the tag handling version used, parsed
  from the response; `undefined` when the API does not return it.
- `SentenceSplittingMode` accepts `'1'` and `'0'`, the API values, which are sent
  unchanged.
- Added the `extraBodyParameters` option to `BaseRequestOptions`, and so to
  `TranslateTextOptions`, `DocumentTranslateOptions`, `RephraseTextOptions` and
  `CorrectTextOptions`.
  It replaces `extraRequestParameters` and behaves the same. Passing both
  throws `ArgumentError`.
- Added `NotFoundError`, thrown when the API answers HTTP 404 on any endpoint.
  `GlossaryNotFoundError` now extends it.
- Added `httpStatusCode` to `DeepLError`: the HTTP status code of the failed
  response, or `undefined` if there was no HTTP response.
- Added `shouldRetry` to `DeepLError` (previously only on `ConnectionError`):
  true for HTTP 429, 5xx and transient network failures. For
  `DeepLAdminClient.createDeveloperKey()` it is true only when the request was
  not processed (HTTP 429, DNS failures and refused connections).
- `isFreeAccountAuthKey()` is exported from the package root.
- Added the `styleProfile` option to `TranslateTextOptions` and
  `DocumentTranslateOptions` to translate text and documents with a style
  profile, given as its ID or a `StyleProfile` object. It is sent as
  `style_profile_id`.
- Added style profiles (`/v3/style_profiles`) to `DeepLClient`:
  `listStyleProfiles()`, `createStyleProfile()`, `getStyleProfile()`,
  `updateStyleProfile()` and `deleteStyleProfile()`. Added the `StyleProfile`,
  `CreateStyleProfileOptions` and `UpdateStyleProfileOptions` types. The
  options accept `extraBodyParameters`, and the linked glossaries, style rule
  lists and translation memories as IDs or objects; the options of
  `updateStyleProfile()` are optional.
- Added spoken terms collections (`/v3/spoken-terms`) to `DeepLClient`:
  `createSpokenTerms()`, `listSpokenTerms()`, `getSpokenTerms()`,
  `updateSpokenTerms()`, `getSpokenTermsEntries()`, `replaceSpokenTermsList()`,
  `deleteSpokenTerms()` and `deleteSpokenTermsList()`. Added the `SpokenTerms`,
  `SpokenTermsList` and `SpokenTermsEntries` types, and the
  `CreateSpokenTermsOptions`, `UpdateSpokenTermsOptions` and
  `ReplaceSpokenTermsListOptions` types, which accept `extraBodyParameters`.
  The options of `updateSpokenTerms()` are optional; without them an empty body
  is sent. Terms are trimmed, then checked and sent trimmed.
- Added the API Pro fields of `GET /v2/usage` to `Usage`: `apiKeyCharacter`,
  `speechToTextMinutes` and `speechToSpeechMinutes` (`UsageDetail`), `products`
  (array of the new `UsageProduct` type), and `startTime` and `endTime`
  (`Date`). They are `undefined` when the response does not contain them, as
  are the `UsageProduct` fields missing from a `products` entry.
  `anyLimitReached()` still checks only the character, document and team
  document usage.
- Added the `DeepLAdminClient` class for the Admin API. It must be created with
  an admin API key and supports managing developer keys
  (`createDeveloperKey()`, `listDeveloperKeys()`, `deactivateDeveloperKey()`,
  `renameDeveloperKey()`, `setDeveloperKeyUsageLimits()`) and retrieving usage
  analytics (`getUsageAnalytics(startDate, endDate, groupBy?)`,
  `getCustomTagUsageAnalytics(startDate, endDate, aggregateBy?, page?)`). Added
  the `HttpClientOptions`, `DeepLAdminClientOptions`, `DeveloperKey`,
  `DeveloperKeyUsageLimits`, `DeveloperKeyUsageLimitsUpdate`, `AdminUsageReport`,
  `AdminUsageBreakdown`, `KeyUsage`, `AdminUsageGroupBy`, `CustomTagUsageReport`,
  `CustomTagUsage`, `CustomTagUsageBreakdown` and `CustomTagUsageAggregateBy`
  types; `AdminUsageGroupBy` and `CustomTagUsageAggregateBy` also accept any
  other string, which is sent unchanged. The developer key methods take a
  trailing options argument (`CreateDeveloperKeyOptions` with `label`,
  `DeactivateDeveloperKeyOptions`, `RenameDeveloperKeyOptions`,
  `SetDeveloperKeyUsageLimitsOptions`) that accepts `extraBodyParameters`.
  `AdminUsageBreakdown` includes `speechToSpeechMinutes`.
  `DeveloperKey.label`, `DeveloperKey.usageLimits`, `KeyUsage.apiKeyLabel`,
  `AdminUsageBreakdown.speechToSpeechMinutes`,
  `CustomTagUsageBreakdown.speechToSpeechMinutes`, `AdminUsageReport.totalUsage`
  and `startDate` and `endDate` of both reports are optional and `undefined`
  when the response does not contain them, never `0`, an all-zero breakdown or
  an invalid `Date`. Report dates are `Date`s at UTC midnight.
- Added `getLanguageResources()` to `DeepLClient`, which retrieves the resources
  supported by the DeepL API and, for each feature, whether the source and/or
  target language must support it. Added the `LanguageResource` and
  `ResourceFeature` types.
  `ResourceFeature.needsSourceSupport` and `needsTargetSupport` are `boolean`
  and `false` when the API omits them.
- Added `getLanguagesForResource()` to `DeepLClient`, which retrieves the languages supported
  by a DeepL API resource (`GET /v3/languages`), whether each is usable as source
  and/or target language, and the features it supports. The optional `include`
  option adds beta languages and features, or features relying on third-party
  providers. Added the `LanguageSupport`, `LanguageFeature`,
  `LanguageResourceName`, `LanguageInclude` and `GetLanguagesForResourceOptions` types.
  `LanguageResourceName` and `LanguageInclude` accept any string in addition to
  their listed values, which is sent unchanged.
- Added `correctText()` to `DeepLClient`, which corrects grammar, spelling and punctuation
  of a string or an array of strings via `POST /v2/write/correct`. Takes an optional
  target language and an optional `CorrectTextOptions` object (`BaseRequestOptions`, so
  `extraBodyParameters`), and returns `WriteResult` objects, like `rephraseText()`.
- Added the `outputFormat` option to `DocumentTranslateOptions`, which requests the file
  format of the translated document, for example `'docx'`. By default the translated
  document has the same format as the input document.
- Added the `enableWatermark` option to `DocumentTranslateOptions`, which adds a
  "Translated by DeepL" watermark to the translated document. Only supported for
  `docx` and `pdf` output.
- Added `translateDocumentWaitUntilDone()`, which polls a document translation
  until it is done and resolves with the final `DocumentStatus`, or rejects with
  a `DeepLError` if the translation fails. Its optional second argument
  (`WaitOptions`) takes `timeoutMs`, after which it rejects with a `DeepLError`.
- Added the `RephraseTextOptions` type with `writingStyle` and `tone`. It
  extends `BaseRequestOptions`, so it also accepts `extraBodyParameters`,
  which are added to the request body and override parameters of the same
  name. `rephraseText()` accepts it as its third argument.
- `createStyleRule()` accepts the name, language, configured rules and custom
  instructions as separate arguments:
  `createStyleRule(name, language, configuredRules?, customInstructions?)`.
  They use the API's names and are sent as given: `configuredRules` as
  `configured_rules` (e.g. `{ dates_and_times: { calendar_era: 'use_bc_and_ad' } }`,
  like `updateStyleRuleConfiguredRules()`), and `customInstructions` as
  `custom_instructions` (`CustomInstructionRequestBody` objects with `label`,
  `prompt` and `source_language`).
- `createStyleRuleCustomInstruction()` and `updateStyleRuleCustomInstruction()`
  accept the label, prompt and optional source language as separate arguments:
  `createStyleRuleCustomInstruction(styleId, label, prompt, sourceLanguage?)` and
  `updateStyleRuleCustomInstruction(styleId, instructionId, label, prompt, sourceLanguage?)`.
- Added `updateMultilingualGlossary(glossary, options?)`, which changes the
  name and merges dictionaries of a multilingual glossary in one request. The new
  `UpdateMultilingualGlossaryOptions` holds `name` and `dictionaries`; only the
  fields that are set are sent, as JSON.
- Added `createMultilingualGlossaryFromCsv()`,
  `updateMultilingualGlossaryDictionaryFromCsv()` and
  `replaceMultilingualGlossaryDictionaryFromCsv()`, which replace the `*WithCsv()`
  methods of the same name and behave the same.
- `createMultilingualGlossary()`, `createMultilingualGlossaryFromCsv()`,
  `updateMultilingualGlossaryName()`, `updateMultilingualGlossaryDictionary()`,
  `updateMultilingualGlossaryDictionaryFromCsv()`,
  `replaceMultilingualGlossaryDictionary()` and
  `replaceMultilingualGlossaryDictionaryFromCsv()` take an optional last
  `options` argument with `extraBodyParameters` (new types
  `CreateMultilingualGlossaryOptions` and
  `ReplaceMultilingualGlossaryDictionaryOptions`).
- `getMultilingualGlossary()` accepts a `MultilingualGlossaryInfo` object as well
  as a glossary ID.

### Changed
- `translateText()` accepts the `glossary` and `glossaryIds` options without a
  source language; the API detects the source language and uses the glossary's
  dictionary for the detected language pair. Document translation with a
  glossary still requires a source language.
- `Formality`, `SentenceSplittingMode`, `TagHandlingMode`, `TagHandlingVersion`
  and `ModelType` accept any string in addition to their listed values, so values
  the API adds later can be passed without a type cast. A `switch` over one of
  these types that ends in a `never` check no longer compiles; add a `default`
  branch.
- Every HTTP 404 response now throws `NotFoundError`; before, only glossary
  requests threw an error class of their own (`GlossaryNotFoundError`, which
  is still thrown there) and other requests threw a plain `DeepLError`.
- The default per-attempt timeout (`minTimeout`) is now 10 seconds instead of
  5 seconds.
- Refused connections (`ECONNREFUSED`), DNS failures (`ENOTFOUND`) and
  unreachable hosts or networks (`EHOSTUNREACH`, `ENETUNREACH`, `ENETDOWN`) are
  now retried, also by `createDeveloperKey()`, and the final `ConnectionError`
  has `shouldRetry` set to true. With the defaults an unreachable server now
  fails after about 16 seconds instead of at once; set `maxRetries: 0` for the
  old behaviour.
- `maxRetries` now counts retries after the first attempt, so every setting
  makes one more attempt than before (default: 6 attempts instead of 5).
- A `Content-Type`, `Content-Length`, `Transfer-Encoding` or `Host` header in the
  `headers` option is now ignored. Before, a `Content-Type` replaced the form
  content type and broke the request.
- The `proxy` option now also accepts a proxy URL string, for example
  `'http://user:pass@proxy.example.com:3128'`, and is typed
  `ProxyConfig | string`; code that reads `options.proxy.host` must first check
  that `proxy` is not a string.
- `TargetLanguageCode` now includes `de-CH`, `de-DE`, `es-ES`, `fr-CA`, `fr-FR`,
  `en` and `pt`; a `Record<TargetLanguageCode, …>` object literal must list
  them.
- `translateDocument()` and `translateDocumentUpload()` now send the `filename`
  option as the file name when the input is a file path; previously they always
  sent the path's base name. The base name remains the default.
- HTTP 401 responses now throw `AuthorizationError`, like 403; previously they
  threw a `DeepLError` with "Unexpected status code".
- `rephraseText()` and `correctText()` now throw `DeepLError` when the response
  contains a different number of improvements than texts sent; previously a
  single text resolved to `undefined` and an array to a shorter array.
- Malformed or non-object API responses now throw `DeepLError`; previously some
  methods (`getSourceLanguages()`, `getTargetLanguages()`, the multilingual
  glossary, style rule, custom instruction, spoken terms and style profile
  methods) let a raw `SyntaxError` or `TypeError` escape.
- `getSourceLanguages()`, `getTargetLanguages()`, and `getGlossaryLanguagePairs()` now call the
  `GET /v3/languages` endpoint instead of the deprecated `GET /v2/languages` and
  `GET /v2/glossary-language-pairs` endpoints. The returned language lists may contain
  additional languages.
- Target languages `en` and `pt` are no longer rejected client-side as deprecated;
  the DeepL API translates them as `en-US` and `pt-PT`.
- The language parameters of `translateText()`, `translateDocument()`,
  `uploadDocument()`, `createGlossary()` and `createGlossaryWithCsv()` accept
  any language code string, so languages the API adds can be used without a new
  release of this package. They use the new `SourceLanguageCodeInput`,
  `TargetLanguageCodeInput` and `LanguageCodeInput` types, which keep editor
  autocompletion for the listed codes. Result types are unchanged.
- README: the document minification section no longer states a 30 MB upload
  limit and links to the DeepL API usage limits instead.

### Deprecated
- `isTranslationMemoryJobComplete()`: use `waitUntilTranslationMemoryJobDone()`
  instead.
- The `'downloaded'` member of `TranslationMemoryJobStatus`: the API does not
  report it for translation memory jobs.
- `uploadDocument()`, `getDocumentStatus()` and `downloadDocument()` are
  deprecated; use `translateDocumentUpload()`, `translateDocumentGetStatus()`
  and `translateDocumentDownload()` instead. They will be removed in the next
  major version.
- `SentenceSplittingMode` values `'on'` and `'default'` are deprecated. Use `'1'`
  instead.
- `extraRequestParameters` is deprecated; use `extraBodyParameters` instead.
  It will be removed in the next major version.
- `Translator` and `TranslatorOptions` are deprecated; use `DeepLClient` and
  `DeepLClientOptions` instead, which support every method of `Translator`.
  They will be removed in the next major version.
- `GlossaryNotFoundError` is deprecated; catch `NotFoundError` instead. It will
  be removed in the next major version.
- `TranslateTextOptions.__path` is deprecated. It is for internal use only
  and will be removed in the next major version.
- `isDocumentTranslationComplete()` is deprecated; use
  `translateDocumentWaitUntilDone()` instead. It will be removed in the next
  major version.
- Passing the writing style and tone of `rephraseText()` as positional
  arguments is deprecated; pass a `RephraseTextOptions` object as the third
  argument instead. The positional form will be removed in the next major
  version.
- Passing a single `CreateStyleRuleRequestBody` object to `createStyleRule()`
  is deprecated, as is the `CreateStyleRuleRequestBody` type; pass separate
  arguments instead. Passing a `CustomInstructionRequestBody` object to
  `createStyleRuleCustomInstruction()` or `updateStyleRuleCustomInstruction()`
  is deprecated; pass the label, prompt and source language as separate
  arguments instead. These object forms and `CreateStyleRuleRequestBody` will be
  removed in the next major version.
- Document minification is deprecated: the `enableDocumentMinification` option
  of `DocumentTranslateOptions`, the `DocumentMinifier` class, and the
  `DocumentMinificationError` and `DocumentDeminificationError` errors. The
  DeepL API accepts larger documents; see the
  [usage limits](https://developers.deepl.com/docs/resources/usage-limits).
  Minification keeps working and will be removed in the next major version.
- `checkStatusCode()` and the internal `*ApiResponse` types used to parse API
  responses (`MultilingualGlossaryDictionaryEntriesApiResponse`,
  `MultilingualGlossaryDictionaryApiResponse`,
  `ListMultilingualGlossaryApiResponse`, `StyleRuleInfoApiResponse`,
  `ListStyleRuleApiResponse`, `TranslationMemoryInfoApiResponse`,
  `ListTranslationMemoryApiResponse`, `TranslationMemorySegmentsApiResponse`,
  `TranslationMemoryImportApiResponse`, `TranslationMemoryExportApiResponse`,
  `TranslationMemoryJobApiResponse` and `LanguageResourceApiResponse`) are
  deprecated. They are internal and will no longer be exported in the next
  major version.
- `createMultilingualGlossaryWithCsv()`,
  `updateMultilingualGlossaryDictionaryWithCsv()` and
  `replaceMultilingualGlossaryDictionaryWithCsv()` are deprecated; use the
  `*FromCsv()` methods of the same name instead. They will be removed in the next
  major version.

### Fixed
- `DeepLAdminClient.createDeveloperKey()` is also retried after a timeout that
  occurred before the connection was established, and its `shouldRetry` is true
  for such a timeout.
- A response with a 3xx status that is not followed as a redirect (for example
  300 or 304) throws a `DeepLError` with its `httpStatusCode` instead of being
  parsed as a successful response.
- A negative or non-integer `maxRetries` option throws an `ArgumentError` when the
  client is constructed. Before, every request failed by throwing `undefined`.
- `deleteMultilingualGlossaryDictionary()` and `deleteSpokenTermsList()` encode a
  space in query values as `%20` instead of `+`.
- `translateDocument()` checks before any request that the input file is
  readable; a missing input still rejects with `DocumentTranslationError`.
- A failed document minification in `translateDocument()` now removes the
  output file it created; previously the empty file was left behind.
- `translateDocumentDownload()` with an output file path no longer crashes the
  process with an uncaught `EEXIST`/`ENOENT` when the path exists or cannot be
  created: it creates the file before the request and rejects. A connection
  failure mid-download in `translateDocumentDownload()`, `translateDocument()` and
  `downloadTranslationMemoryExport()` rejects with a `ConnectionError` instead
  of an uncaught or raw stream error.
- Glossary terms are trimmed before they are validated and sent by
  `createGlossary()`, `createMultilingualGlossary()`,
  `updateMultilingualGlossary()`, `updateMultilingualGlossaryDictionary()` and
  `replaceMultilingualGlossaryDictionary()`, so `' foo '` is sent as `'foo'` and
  a whitespace-only term throws a `DeepLError` before any request.
- `getUsage()` leaves `character`, `document` and `teamDocument` undefined
  when the response's count or limit for them is not a number, as it already did
  for the API Pro usage fields. Before, a `null` or string value was returned as
  the count or limit.
- `isTranslationMemoryJobComplete()`, `importTranslationMemoryFromFilepath()` and
  `exportTranslationMemoryToFilepath()` keep polling on an unknown status or a
  job without results instead of rejecting; the timeout bounds the wait.
- Translation memory and job IDs are URL-encoded in request paths.
- `exportTranslationMemoryToFilepath()` checks for an existing output file and
  an unwritable or missing output directory before it creates the export job,
  and throws the same Node error (`EEXIST`, `ENOENT`, `EACCES`) as before;
  before, it was thrown only after the export had been created and waited for.
- `DocumentStatus.ok()` is now true for every status except `'error'`. Before,
  a status the library did not know made `translateDocument()` and
  `translateDocumentWaitUntilDone()` stop polling and reject with
  `unknown error`.
- The document ID is now URL-encoded in the request paths of the document
  status and download methods.
- `extraBodyParameters` (and `extraRequestParameters`) of `translateText()` and
  `uploadDocument()`/`translateDocument()` now replace every parameter of the same
  name set by the library. Before, parameters appended after the languages and
  glossaries, such as `text`, `split_sentences`, `style_id` or `output_format`, were
  sent twice.
- `translateText()` no longer writes the lower-cased `splitSentences` value back into
  the caller's options object.
- The authentication key is trimmed before it is checked, used for the free
  account (`:fx`) detection and sent; a whitespace-only key is rejected.
- `downloadTranslationMemoryExport()` no longer hangs on Node 16 and 17 when the output file
  already exists. It now rejects with `EEXIST` before downloading anything, on every Node
  version, and leaves the existing file unchanged.
- `createMultilingualGlossary()`, `createMultilingualGlossaryWithCsv()` and
  `listMultilingualGlossaries()` now throw `GlossaryNotFoundError` on HTTP 404,
  like the other multilingual glossary methods.
- The glossary ID is now URL-encoded in the request paths of the multilingual
  glossary methods, and the language codes of
  `deleteMultilingualGlossaryDictionary()` in its query string.
- `replaceMultilingualGlossaryDictionary()` and
  `replaceMultilingualGlossaryDictionaryWithCsv()` now send a JSON body, the only
  format the API documents for this request; before they sent form-encoded data.

### Security
- Updated `follow-redirects` to 1.16.2 in the lockfile to resolve the
  high-severity advisory GHSA-mrwp-f3q8-3g9p.

## [1.28.1] - 2026-10-09
### Security
- Bumped `axios` to `^1.20.0` and `adm-zip` to `^0.6.1` to resolve
  high-severity npm audit advisories in production dependencies.

## [1.28.0] - 2026-08-11
### Added
- Added support for using multiple glossaries in text and document translation
  via the `glossaryIds` option (up to 5 glossary IDs) in `TranslateTextOptions`
  and `DocumentTranslateOptions`.
- Added support for style rules in document translation via the `styleRule`
  option in `DocumentTranslateOptions`.
- Added support for translation memories in document translation via the
  `translationMemory` and `translationMemoryThreshold` options in
  `DocumentTranslateOptions`.
- Added support for the translation memory management APIs:
  `getTranslationMemory()`, `listTranslationMemorySegments()`,
  `deleteTranslationMemory()`, `createTranslationMemoryImport()`,
  `uploadTranslationMemoryFile()`, `createTranslationMemoryExport()`,
  `getTranslationMemoryJob()`, `isTranslationMemoryJobComplete()`, and
  `downloadTranslationMemoryExport()`, along with the
  `importTranslationMemoryFromFilepath()` and
  `exportTranslationMemoryToFilepath()` convenience functions that create the
  job, transfer the TMX file, and wait for the job to finish. Because the API
  detects the file upload asynchronously, an import job keeps reporting
  `awaiting_input` for a while after the upload; the wait loop polls through
  that status and accepts an optional `timeoutMs` to bound the wait.
- Added the `TranslationMemorySegments`, `TranslationMemorySegment`,
  `TranslationMemoryTargetSegment`, `TranslationMemorySegmentsOptions`,
  `TranslationMemoryImport`, `TranslationMemoryExport`, `TranslationMemoryJob`,
  `TranslationMemoryJobResult`, and `TranslationMemoryJobStatus` types.
- Added optional `creationTime` and `updatedTime` fields to
  `TranslationMemoryInfo`.

### Changed
- Requests to the pre-signed storage URLs used for translation memory import and export now
  go through a separate HTTP client that is constructed without the DeepL `Authorization`
  header, instead of stripping it per request. Headers supplied via `TranslatorOptions.headers`
  are no longer sent to those URLs either — only the `User-Agent` and the per-request
  `Content-Type`. Proxy settings are unaffected.

### Fixed
- The debug log helper no longer crashes when axios error fields return a non-primitive from `toString` or `Symbol.toPrimitive`.

### Security
- Bumped `axios` to `^1.19.0`, `form-data` to `^3.0.5`, and `adm-zip` to
  `^0.6.0` to resolve high-severity npm audit advisories in production
  dependencies.

## [1.27.0] - 2026-04-27
### Changed
- Replaced the `uuid` dependency with Node's built-in `crypto.randomUUID()`.
  Resolves GHSA-w5hq-g745-h8pq (`uuid <14.0.0`) and removes a runtime
  dependency.
- Bumped minimum Node version from `>=12.0` to `>=14.17`. Node 12 reached
  end of life in April 2022, and `crypto.randomUUID()` is available from
  Node 14.17 onward.

### Fixed
- HTTP requests that fail with `ECONNRESET`, `EPIPE`, or `EAI_AGAIN` are now
  retried. Previously these were classified as non-retryable, surfacing
  transient transport failures (e.g. stale keep-alive sockets) as hard errors
  on the first attempt. Behavior now aligns with deepl-python.

### Security
- Bump follow-redirects to 1.16.0 due to GHSA-r4q5-vmmm-2653.

## [1.26.0] - 2026-04-09
### Added
- Added support for translation memories in text translation via
  `translationMemory` and `translationMemoryThreshold` options in
  `translateText()`.
- Added `listTranslationMemories()` method to the `DeepLClient` class for
  listing available translation memories.

### Changed
- Bumped `axios` dependency due to CVE-2025-62718

### Fixed
- Fix write tests that broke from language expansion

## [1.25.0] - 2026-03-26
### Added
- Added new language constants from January 2026 API release of 81 new languages.
- Added `jsonBody` option to `SendRequestOptions`, enabling JSON-encoded API calls.
- Added support for style rules CRUD endpoints in the `DeepLClient` class:
  `createStyleRule()`, `getStyleRule()`, `updateStyleRuleName()`,
  `updateStyleRuleConfiguredRules()`, and `deleteStyleRule()`.
- Added support for style rule custom instruction CRUD endpoints in the
  `DeepLClient` class: `createStyleRuleCustomInstruction()`,
  `getStyleRuleCustomInstruction()`, `updateStyleRuleCustomInstruction()`,
  and `deleteStyleRuleCustomInstruction()`.
  Please refer to the README for usage instructions.

### Changed
- Updated formality tests to accept either formal or informal output when using default formality,
  since default formality is now automatic.
- Removed Node 12 from the CI as it broke and is end-of-life.
- Updated our model type tests to expect the `model_type_used` to be populated when the `model_type` is specified in the request
- Updated a tag handling test to add a missing `</p>` tag
- Improved `NotFoundException` error message by removing the misleading "check server_url" suggestion.
- Bumped `axios` dependency due to CVE-2026-25639

## [1.24.0] - 2025-12-10
### Added
- Added `tagHandlingVersion` parameter to `translateText()` to specify which version of the tag handling algorithm to use. Options are `v1` and `v2`.

## [1.23.0] - 2025-12-03
### Added
- Added `customInstructions` parameter to `translateText()` to customize translation
  behavior with up to 10 instructions (max 300 characters each). Only supported for
  target languages: `de`, `en`, `es`, `fr`, `it`, `ja`, `ko`, `zh` and their variants.
  Note: using the `customInstructions` parameter will use `quality_optimized` model type
  as the default. Requests combining `customInstructions` and the `latency_optimized`
  model type will be rejected.

## [1.22.0] - 2025-11-12
### Added
- Added support for the `GET /v3/style_rules` endpoint in the client library, the
  implementation can be found in the `DeepLClient` class. Please refer to the
  README for usage instructions
- Added `styleId` option to `translateText()` and `translateDocument()` which allows text and document translation with
  style rules.

## [1.21.0] - 2025-11-03
### Added
- Added `extraRequestParameters` option to text and document translation methods to pass arbitrary parameters in the request body. This can be used to access beta features or override built-in parameters (such as `target_lang`, `source_lang`, etc.).

## [1.20.0] - 2025-10-08
### Added
- Official support for Node.js versions 20, 22 and 24

### Fixed
- Fixed document minification/deminification to preserve translated content. Previously, when document minification was enabled, the deminify process would use the original minified file instead of the translated version, causing translations to be lost.
- Fixed handling of documents without media files during translation. The library now correctly processes documents that don't contain embedded media.

## [1.19.1] - 2025-09-16
### Changed
- Update form-data lib due to https://github.com/advisories/GHSA-fjxv-7rqg-78g4
- Fixed `targetLang` parameter in `DeepLClient::rephraseText` to be an optional `string` parameter.
- Update brace-expansion lib due to https://github.com/advisories/GHSA-v6h2-p8h4-qcjw
- Update axios lib due to https://github.com/advisories/GHSA-4hjh-wcwx-xvwj

## [1.19.0] - 2025-06-26
### Added
- Add new supported language codes to the translation and glossary language types.

## [1.18.0] - 2025-05-07
### Added
- Include `x-trace-id` response headers in debug logs
- Added support for the /v3 Glossary APIs in the client library while providing backwards
  compatibility for the previous /v2 Glossary endpoints. Please refer to the README for
  usage instructions.

### Fixed
- Upgrade Babel library

## [1.17.3] - 2025-03-11
### Changed
- Upgrade axios lib due to https://github.com/advisories/GHSA-jr5f-v2jv-69x6

## [1.17.2] - 2025-03-06
### Added
- Added option to override translate path

## [1.17.1] - 2025-03-04
### Added
- Update list of supported target languages

### Changed
- Adjust environment variable handling to avoid side effects in the published library

## [1.17.0] - 2025-02-25
### Added
- Added document minification as a feature before document translation, to
  allow translation of large docx or pptx files. For more info check the README.
- Added .env.example file with `dotenv` library for environment variables management
- Improve unit tests

### Changed
- Upgrade cross-spawn library (see https://github.com/advisories/GHSA-3xgq-45jj-v275)

## [1.16.0] - 2025-01-22
### Added
- Added support for the Write API in the client library, the implementation
  can be found in the `DeepLClient` class. Please refer to the README for usage
  instructions.

### Changed
- The main functionality of the library is now also exposed via the `DeepLClient`
  class. Please change your code to use this over the `Translator` class whenever
  convenient.

## [1.15.0] - 2024-11-15
### Added
- Added `modelType` option to `translateText()` to use models with higher
  translation quality (available for some language pairs), or better latency.
  Options are `'quality_optimized'`, `'latency_optimized'`, and  `'prefer_quality_optimized'`
- Added the `modelTypeUsed` field to `translateText()` response, that
  indicates the translation model used when the `modelType` option is
  specified.

## [1.14.0] - 2024-09-17
### Added
- Added `billedCharacters` field to text translation response.

## [1.13.1] - 2024-08-14
### Added
- Added supported glossary languages: Danish (`'da'`), Norwegian (bokmål)
  (`'nb'`), and Swedish (`'sv'`). The corresponding glossary language code
  TypeScript types are extended.

  Note: older library versions also support the new glossary language pairs,
  this update only adds new types.

### Security
- Increase `axios` locked-version due to security
  [vulnerability in axios <1.7.3](https://github.com/advisories/GHSA-8hc4-vh64-cxmj)

## [1.13.0] - 2024-04-12
### Added
- Add possibility to add extra parameters to a translation request (both text and document).
  DeepL engineers use this to test features in the API before they are released. Library users
  who cannot update their DeepL library dependency could use these extra parameters to access
  features in the API that are released in the future.

### Security
- Increase `follow-redirects` locked-version due to security
  [vulnerability in follow-redirects <1.15.5](https://github.com/advisories/GHSA-cxjh-pqwp-8mfp)

## [1.12.0] - 2024-02-27
### Added
- New language available: Arabic (`'ar'`). Add language code constants and tests.
  Arabic is currently supported only for text translation; document translation
  support for Arabic is coming soon.

  Note: older library versions also support the new language, this update only adds new code constants.

## [1.11.1] - 2024-01-26
### Fixed
- Dependencies: Update `follow-redirects` due to security vulnerability

### Security
- Increase `axios` requirement to `^1.6.4` to avoid
  [vulnerability in follow-redirects <1.15.4](https://github.com/advisories/GHSA-jchw-25xp-jwwc)

## [1.11.0] - 2023-11-03
### Added
- Add optional `context` parameter for text translation, that specifies
  additional context to influence translations, that is not translated itself.

### Changed
- Added notice in Readme that starting in 2024 the library will drop support for
  Node versions that are officially end-of-life.
- Keep-Alive is now used by HTTP(S) agent, to reduce latency for subsequent API requests.

### Fixed
- CI: silence npm audit warnings in non-production dependencies due to
  currently-unresolvable [vulnerability in semver <7.5.2](https://github.com/npm/node-semver/pull/564).
- Increase axios dependency to >=1.2.2, due to [bug in axios v1.2.1](https://github.com/axios/axios/issues/5346).
- Added supported glossary languages: Italian (it), Dutch (nl), Polish (pl),
  Portuguese (pt), Russian (ru) and Chinese (zh). The corresponding glossary
  language code TypeScript types are extended.

  Note: older library versions also support the new glossary language pairs,
  this update only adds new types.
- Fixed typo in readme: `createGlossaryWithCsv` not `createGlossaryFromCsv`
  * Issue [#36](https://github.com/DeepL/deepl-node/issues/36) thanks to
    [phenomen](https://github.com/phenomen).

## [1.10.2] - 2023-06-02
### Fixed
- Fixed erroneous version bump

## [1.10.1] - 2023-06-02
### Fixed
- Limit example typescript version to 5.0 due to Node 12 incompatibility

## [1.10.0] - 2023-06-01
### Fixed
- Changed document translation to poll the server every 5 seconds. This should greatly reduce observed document translation processing time.
- Fix getUsage request to be a HTTP GET request, not POST.

## [1.9.0] - 2023-03-22
### Added
- Added platform and node version information to the user-agent string that is sent with API calls, along with an opt-out.
- Added method for applications that use this library to identify themselves in API requests they make.

### Fixed
- Fixed proxy example code in README

## [1.8.0] - 2023-01-26
### Added
- New languages available: Korean (`'ko'`) and Norwegian (bokmål) (`'nb'`). Add
  language code constants and tests.

  Note: older library versions also support the new languages, this update only
  adds new code constants.

## [1.7.5] - 2023-01-25
### Fixed
- Also send options in API requests even if they are default values.

## [1.7.4] - 2023-01-09
### Fixed
- Omit undefined `supportsFormality` field for source languages.

## [1.7.3] - 2023-01-04
### Changed
- CI: suppress `npm audit` warnings for dev dependencies, due to CVE in
  `eslint-plugin-import > tsconfig-paths > json5`.

### Fixed
- Support `axios` v1.2.1, that resolves the issue in v1.2.0.

## [1.7.2] - 2022-11-24
### Fixed
- Limit `axios` to v1.1.3 or lower due to an issue in v1.2.0.
  * This is a temporary workaround until the issue is resolved.

## [1.7.1] - 2022-10-12
### Fixed
- Prefer `for .. of` loops to `for .. in` loops, to handle cases where array
  prototype has been modified.
  * Issue [#10](https://github.com/DeepL/deepl-node/issues/10) thanks to
    [LorenzoJokhan](https://github.com/LorenzoJokhan)
- Node 18 is supported, this is now explicitly documented.

## [1.7.0] - 2022-09-30
### Added
- Add formality options `'prefer_less'` and `'prefer_more'`.

### Changed
- Requests resulting in `503 Service Unavailable` errors are now retried.
  Attempting to download a document before translation is completed will now
  wait and retry (up to 5 times by default), rather than rejecting.

## [1.6.0] - 2022-09-09
### Added
- New language available: Ukrainian (`'uk'`). Add language code constant and
  tests.

  Note: older library versions also support new languages, this update only
  adds new code constant.

## [1.5.0] - 2022-08-19
### Added
- Add proxy support.

## [1.4.0] - 2022-08-09
### Added
- Add `createGlossaryWithCsv()` allowing glossaries downloaded from website to
  be easily uploaded to API.

## [1.3.2] - 2022-08-09
### Changed
- Update contributing guidelines, we can now accept Pull Requests.

### Fixed
- Fix GitLab CI config.
- Correct language code case in `getSourceLanguages()` and
  `getTargetLanguages()` result.
- Use TypeScript conditional types on `translateText()` to fix TS compiler
  errors.
  * Issue [#9](https://github.com/DeepL/deepl-node/issues/9) thanks to
    [Jannis Blossey](https://github.com/jblossey)

## [1.3.1] - 2022-05-18
Replaces version 1.3.0 which was broken due an incorrect package version.

### Added
- New languages available: Indonesian (`'id'`) and Turkish (`'tr'`). Add
  language code constants and tests.

  Note: older library versions also support the new languages, this update only
  adds new code constants.

### Changed
- Change return type of `nonRegionalLanguageCode()` to newly-added type
  `NonRegionalLanguageCode`.

## [1.3.0] - 2022-05-18
Due to an incorrect package version, this version was removed.

## [1.2.2] - 2022-04-20
### Added
- Glossaries are now supported for language pairs: English <-> Japanese and
  French <-> German. The corresponding glossary language code TypeScript types
  are extended.

  Note: older library versions also support the new glossary language pairs,
  this update only adds new types.

## [1.2.1] - 2022-04-14
### Changed
- Simplify and widen the accepted version range for `node` and `@types/node`.

## [1.2.0] - 2022-04-13
### Added
- Add `errorMessage` property to `DocumentStatus`, describing the error in case
  of document translation failure.

## [1.1.1] - 2022-04-12
### Fixed
- Fix some tests that intermittently failed.
- Fix `isDocumentTranslationComplete()` to reject if document translation fails.

## [1.1.0] - 2022-03-22
### Added
- Add support for HTML tag handling.

### Fixed
- Fix spurious test failures.

## [1.0.0] - 2019-02-04
This version of the package on NPM refers to an earlier unofficial DeepL Node.js
client library, which can be found [here](https://github.com/icrotz/deepl). The
official DeepL Node.js client library took over this package name. Thanks to
[Tristan De Oliveira](https://github.com/icrotz) for transferring the package
ownership.

[Unreleased]: https://github.com/DeepL/deepl-node/compare/v2.2.0...HEAD
[2.2.0]: https://github.com/DeepL/deepl-node/compare/v2.1.0...v2.2.0
[2.1.0]: https://github.com/DeepL/deepl-node/compare/v2.0.1...v2.1.0
[2.0.1]: https://github.com/DeepL/deepl-node/compare/v2.0.0...v2.0.1
[2.0.0]: https://github.com/DeepL/deepl-node/compare/v1.29.0...v2.0.0
[1.29.0]: https://github.com/DeepL/deepl-node/compare/v1.28.1...v1.29.0
[1.28.1]: https://github.com/DeepL/deepl-node/compare/v1.28.0...v1.28.1
[1.28.0]: https://github.com/DeepL/deepl-node/compare/v1.27.0...v1.28.0
[1.27.0]: https://github.com/DeepL/deepl-node/compare/v1.26.0...v1.27.0
[1.26.0]: https://github.com/DeepL/deepl-node/compare/v1.25.0...v1.26.0
[1.25.0]: https://github.com/DeepL/deepl-node/compare/v1.24.0...v1.25.0
[1.24.0]: https://github.com/DeepL/deepl-node/compare/v1.23.0...v1.24.0
[1.23.0]: https://github.com/DeepL/deepl-node/compare/v1.22.0...v1.23.0
[1.22.0]: https://github.com/DeepL/deepl-node/compare/v1.21.0...v1.22.0
[1.21.0]: https://github.com/DeepL/deepl-node/compare/v1.20.0...v1.21.0
[1.20.0]: https://github.com/DeepL/deepl-node/compare/v1.19.1...v1.20.0
[1.19.1]: https://github.com/DeepL/deepl-node/compare/v1.19.0...v1.19.1
[1.19.0]: https://github.com/DeepL/deepl-node/compare/v1.18.0...v1.19.0
[1.18.0]: https://github.com/DeepL/deepl-node/compare/v1.17.3...v1.18.0
[1.17.3]: https://github.com/DeepL/deepl-node/compare/v1.17.2...v1.17.3
[1.17.2]: https://github.com/DeepL/deepl-node/compare/v1.17.1...v1.17.2
[1.17.1]: https://github.com/DeepL/deepl-node/compare/v1.17.0...v1.17.1
[1.17.0]: https://github.com/DeepL/deepl-node/compare/v1.16.0...v1.17.0
[1.16.0]: https://github.com/DeepL/deepl-node/compare/v1.15.0...v1.16.0
[1.15.0]: https://github.com/DeepL/deepl-node/compare/v1.14.0...v1.15.0
[1.14.0]: https://github.com/DeepL/deepl-node/compare/v1.13.1...v1.14.0
[1.13.1]: https://github.com/DeepL/deepl-node/compare/v1.13.0...v1.13.1
[1.13.0]: https://github.com/DeepL/deepl-node/compare/v1.12.0...v1.13.0
[1.12.0]: https://github.com/DeepL/deepl-node/compare/v1.11.1...v1.12.0
[1.11.1]: https://github.com/DeepL/deepl-node/compare/v1.11.0...v1.11.1
[1.11.0]: https://github.com/DeepL/deepl-node/compare/v1.10.2...v1.11.0
[1.10.2]: https://github.com/DeepL/deepl-node/compare/v1.10.1...v1.10.2
[1.10.1]: https://github.com/DeepL/deepl-node/compare/v1.10.0...v1.10.1
[1.10.0]: https://github.com/DeepL/deepl-node/compare/v1.9.0...v1.10.0
[1.9.0]: https://github.com/DeepL/deepl-node/compare/v1.8.0...v1.9.0
[1.8.0]: https://github.com/DeepL/deepl-node/compare/v1.7.5...v1.8.0
[1.7.5]: https://github.com/DeepL/deepl-node/compare/v1.7.4...v1.7.5
[1.7.4]: https://github.com/DeepL/deepl-node/compare/v1.7.3...v1.7.4
[1.7.3]: https://github.com/DeepL/deepl-node/compare/v1.7.2...v1.7.3
[1.7.2]: https://github.com/DeepL/deepl-node/compare/v1.7.1...v1.7.2
[1.7.1]: https://github.com/DeepL/deepl-node/compare/v1.7.0...v1.7.1
[1.7.0]: https://github.com/DeepL/deepl-node/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/DeepL/deepl-node/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/DeepL/deepl-node/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/DeepL/deepl-node/compare/v1.3.2...v1.4.0
[1.3.2]: https://github.com/DeepL/deepl-node/compare/v1.3.1...v1.3.2
[1.3.1]: https://github.com/DeepL/deepl-node/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/DeepL/deepl-node/compare/v1.2.2...v1.3.0
[1.2.2]: https://github.com/DeepL/deepl-node/compare/v1.2.1...v1.2.2
[1.2.1]: https://github.com/DeepL/deepl-node/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/DeepL/deepl-node/compare/v1.1.1...v1.2.0
[1.1.1]: https://github.com/DeepL/deepl-node/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/DeepL/deepl-node/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/DeepL/deepl-node/releases/tag/v1.0.0
