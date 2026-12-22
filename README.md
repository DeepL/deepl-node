# deepl-node

[![Version](https://img.shields.io/npm/v/deepl-node.svg)](https://www.npmjs.org/package/deepl-node)
[![Minimum node.js version](https://img.shields.io/node/v/deepl-node.svg)](https://npmjs.com/package/deepl-node)
[![License: MIT](https://img.shields.io/badge/license-MIT-blueviolet.svg)](https://github.com/DeepL/deepl-node/blob/main/LICENSE)

Official Node.js Client Library for the DeepL API.

The [DeepL API][api-docs] is a language translation API that allows other
computer programs to send texts and documents to DeepL's servers and receive
high-quality translations. This opens a whole universe of opportunities for
developers: any translation product you can imagine can now be built on top of
DeepL's best-in-class translation technology.

The DeepL Node.js library offers a convenient way for applications written for
Node.js to interact with the DeepL API. We intend to support all API functions
with the library, though support for new features may be added to the library
after they're added to the API.

## Getting an authentication key

To use the package, you'll need an API authentication key. To get a key,
[please create an account here][create-account]. With a DeepL API Free account
you can translate up to 500,000 characters/month for free.

## Installation

`npm install deepl-node`

### Requirements

The package supports Node.js 18 and later.

TypeScript projects need `@types/node` in their own `devDependencies`.

Upgrading from 1.x? See the [upgrade guide to 2.0.0](upgrading_to_v2.md) for the breaking changes
and how to migrate.

We strongly recommend using a Node.js version that is still maintained. You can find the Node versions and support timelines [here][node-version-list].

## Usage

Import the package and construct a `DeepLClient`. The first argument is a string
containing your API authentication key as found in your
[DeepL Pro Account][pro-account].

Be careful not to expose your key, for example when sharing source code.

An example using `async`/`await` and ES Modules:

```javascript
import * as deepl from 'deepl-node';

const authKey = "f63c02c5-f056-..."; // Replace with your key
const deeplClient = new deepl.DeepLClient(authKey);

(async () => {
    const result = await deeplClient.translateText('Hello, world!', null, 'fr');
    console.log(result.text); // Bonjour, le monde !
})();
```

This example is for demonstration purposes only. In production code, the
authentication key should not be hard-coded, but instead fetched from a
configuration file or environment variable.

If you are using CommonJS, you should instead require the package:

```javascript
const deepl = require('deepl-node');
const deeplClient = new deepl.DeepLClient(authKey);
```

`DeepLClient` accepts options as the second argument, see
[Configuration](#configuration) for more information.

The `Translator` class of earlier versions has been removed. `DeepLClient` has
all of its methods with the same signatures, so replace
`new deepl.Translator(...)` with `new deepl.DeepLClient(...)` and
`TranslatorOptions` with `DeepLClientOptions`.

All `DeepLClient` functions return promises, and for brevity the examples in this
file use `await` and `try`/`catch` blocks, however Promise-chaining is also
possible:

```javascript
deeplClient
    .translateText('Hello, world!', null, 'fr')
    .then((result) => {
        console.log(result.text); // Bonjour, le monde !
    })
    .catch((error) => {
        console.error(error);
    });
```

The package also supports TypeScript:

```typescript
import * as deepl from 'deepl-node';

(async () => {
    const targetLang: deepl.TargetLanguageCode = 'fr';
    const results = await deeplClient.translateText(
        ['Hello, world!', 'How are you?'],
        null,
        targetLang,
    );
    results.map((result: deepl.TextResult) => {
        console.log(result.text); // Bonjour, le monde !
    });
})();
```

### Translating text

To translate text, call `translateText()`. The first argument is a string
containing the text you want to translate, or an array of strings if you want to
translate multiple texts.

The second and third arguments are the source and target language codes.
Language codes are **case-insensitive** strings according to ISO 639-1, for
example `'de'`, `'fr'`, `'ja'`. Some target languages also include the regional
variant according to ISO 3166-1, for example `'en-US'`, or `'pt-BR'`. Target
languages without a variant use a default variant, for example `'en'` translates
to `'en-US'` and `'pt'` to `'pt-PT'`. The source language also accepts `null`
(JavaScript callers may also pass `undefined`) to enable auto-detection of the
source language.

The language parameters accept any language code returned by
`getSourceLanguages()` and `getTargetLanguages()`, not only the members of the
`SourceLanguageCode` and `TargetLanguageCode` types. In TypeScript, a code held
in a `string` variable can be passed without a cast; the codes are sent to the
API unchanged apart from the case standardization.

The last argument to `translateText()` is optional, and specifies extra
translation options, see [Text translation options](#text-translation-options)
below.

`translateText()` returns a Promise that fulfills with a `TextResult`, or an
array of `TextResult`s corresponding to your input text(s). `TextResult` has the
following properties:
- `text` is the translated text,
- `detectedSourceLang` is the detected source language code,
- `billedCharacters` is the number of characters billed for the text.
- `modelTypeUsed` indicates the translation model used, but is `undefined`
  unless the `modelType` option is specified.
- `tagHandlingVersion` is the tag handling version used (for example `'v2'`), or
  `undefined` unless the `tagHandling` option is specified.
- `customizations` reports how the requested `customizations` were applied to
  this text, or is `undefined` unless the request triggers it (for example with
  `customizations.onNoMatch`, several translation memories, or
  `showTranslationMemoryMatches`). Every field is optional:
  - `glossaryIds`: the IDs of the glossaries applied to this text; an empty
    array means every glossary was skipped. Returned when the request sets
    `customizations.onNoMatch` together with glossaries.
  - `skippedTranslationMemories`: the translation memories left out for this
    text, each with `translationMemoryId` and `reason` (for example
    `'not_found'` or `'language_pair_not_supported'`). Returned when the request
    lists several translation memories.
  - `translationMemorySearchCapped`: `true` if the translation memories were too
    large to search in full.
  - `translationMemoryMatches`: the translation memory segments used in this
    translation, returned when the request sets `showTranslationMemoryMatches`.
    Each `TranslationMemoryMatch` has `translationMemoryId`, `segmentId`,
    `matchScore` (up to 100, a number such as `87.5`) and `textRanges`, the parts
    of the translated text taken from the segment as `TextRange`s with `start`
    and `end` (`textRanges` is absent when `tagHandling` is set). The offsets are
    Unicode code points, not JavaScript string indices: for text with emoji or
    other characters outside the Basic Multilingual Plane, use
    `Array.from(text).slice(start, end).join('')`. An empty array means nothing
    from the translation memories reached the translated text.

```javascript
// Translate text into a target language, in this case, French:
const translationResult = await deeplClient.translateText('Hello, world!', 'en', 'fr');
console.log(translationResult.text); // 'Bonjour, le monde !'

// Translate multiple texts into British English:
const translations = await deeplClient.translateText(
    ['お元気ですか？', '¿Cómo estás?'],
    null,
    'en-GB',
);
console.log(translations[0].text); // 'How are you?'
console.log(translations[0].detectedSourceLang); // 'ja'
console.log(translations[0].billedCharacters); // 7 - the number of characters in the source text "お元気ですか？"
console.log(translations[1].text); // 'How are you?'
console.log(translations[1].detectedSourceLang); // 'es'
console.log(translations[1].billedCharacters); // 12 - the number of characters in the source text "¿Cómo estás?"

// Translate into German with less and more Formality:
console.log(await deeplClient.translateText('How are you?', null, 'de', { formality: 'less' })); // 'Wie geht es dir?'
console.log(await deeplClient.translateText('How are you?', null, 'de', { formality: 'more' })); // 'Wie geht es Ihnen?'
```

#### Text translation options

-   `splitSentences`: specify how input text should be split into sentences,
    default: `'1'`.
    -   `'1'`: input text will be split into sentences using both newlines and
        punctuation.
    -   `'0'` or `'off'`: input text will not be split into sentences. Use this for
        applications where each input text contains only one sentence.
    -   `'nonewlines'`: input text will be split into sentences using punctuation
        but not newlines.
-   `preserveFormatting`: controls automatic-formatting-correction. Set to `true`
    to prevent automatic-correction of formatting, default: `false`.
-   `formality`: controls whether translations should lean toward informal or
    formal language. This option is only available for some target languages, see
    [Listing available languages](#listing-available-languages). Use the
    `prefer_*` options to apply formality if it is available for the target  
    language, or otherwise fallback to the default.
    - `'less'`: use informal language.
    - `'more'`: use formal, more polite language.
    - `'default'`: use default formality.
    - `'prefer_less'`: use informal language if available, otherwise default.
    - `'prefer_more'`: use formal, more polite language if available, otherwise default.
-   `customizations`: the glossaries, style rule, custom instructions, translation
    memories and example documents to use with translation, as an object with these
    optional fields. Only the fields you set are sent. The API checks the limits.
    -   `glossaryIds`: up to 5 glossaries, as an array of glossary ID strings,
        `MultilingualGlossaryInfo`, or `GlossaryInfo` objects. Glossaries are applied in
        the order given, with the first matching term taking precedence.
    -   `styleRule`: a style rule, either as a string containing the style rule ID, or a
        `StyleRuleInfo` as returned by `getAllStyleRules()`.
    -   `customInstructions`: up to 10 instructions to customize the translation, each
        with a maximum of 300 characters (see `customInstructions` below for the
        supported target languages and model type).
    -   `translationMemories`: up to 5 translation memories, as an array of
        `{ translationMemory, threshold? }` objects. `translationMemory` is a translation
        memory ID string or a `TranslationMemoryInfo`; `threshold` (50 to 100, default 75)
        is the minimum matching percentage. One threshold applies to all: set it on the
        first entry or give every entry the same value. The best match across all
        translation memories is used.
    -   `exampleDocumentIds`: example documents to guide the translation, as an array of
        example document ID strings or `ExampleDocumentInfo` objects.
    -   `onNoMatch`: what happens to a text when a glossary in `glossaryIds` has no
        dictionary for its language pair: `'fail'` (the API default) rejects the
        request, `'skip'` translates the text without that glossary. It affects
        glossaries only.

    `customizations` cannot be combined with `glossary`, `glossaryIds`, `styleRule`,
    `styleProfile`, `translationMemory`, `translationMemoryThreshold` or
    `customInstructions`: `translateText()` then throws a `CustomizationsConflictError`
    (an `ArgumentError`) before sending a request.
-   `glossary` (deprecated, use `customizations.glossaryIds` instead): specifies a
    glossary to use with translation, either as a string
    containing the glossary ID, or a `MultilingualGlossaryInfo`/`GlossaryInfo` as returned by
    `getMultilingualGlossary()`/`getGlossary()`.
-   `glossaryIds` (deprecated, use `customizations.glossaryIds` instead): specifies up
    to 5 glossaries to use with translation, as an array of
    glossary ID strings, `MultilingualGlossaryInfo`, or `GlossaryInfo` objects. Glossaries are
    applied in the order given, with the first matching term taking precedence. Cannot be
    combined with the singular `glossary` option.
-   `styleRule` (deprecated, use `customizations.styleRule` instead): specifies a style
    rule to use with translation, either as a string
    containing the style rule ID, or a `StyleRuleInfo` as returned by `getAllStyleRules()`.
-   `styleProfile`: specifies a style profile to use with translation, either as a
    string containing the style profile ID, or a `StyleProfile` as returned by
    `getStyleProfile()`. The profile applies its linked glossaries, style rule lists and
    translation memories; a component that does not fit the language pair is left out.
    Does not require `sourceLang`. Cannot be combined with `glossary`, `glossaryIds`,
    `styleRule`, `translationMemory`, `translationMemoryThreshold` or
    `customInstructions`; the API rejects such requests. Cannot be combined with
    `customizations` either.
-   `translationMemory` (deprecated, use `customizations.translationMemories`
    instead): specifies a translation memory to use with translation,
    either as a string containing the translation memory ID, or a
    `TranslationMemoryInfo` as returned by `listTranslationMemories()`.
-   `translationMemoryThreshold` (deprecated, use `customizations.translationMemories`
    instead): a number from 0 to 100 that specifies the
    minimum matching percentage for translation memory matches. We recommend
    a minimum threshold of 75%.
-   `showTranslationMemoryMatches`: set to `true` to return the translation memory
    segments used in each translation, in `customizations.translationMemoryMatches`
    of the `TextResult`. Needs a translation memory on the request
    (`customizations.translationMemories`, `translationMemory` or one linked
    through `styleProfile`); the API rejects the request otherwise. Can be combined
    with `customizations` and `styleProfile`.
-   `context`: specifies additional context to influence translations, that is not
    translated itself. Characters in the `context` parameter are not counted toward billing.
    See the [API documentation][api-docs-context-param] for more information and
    example usage.
-   `customInstructions` (deprecated, use `customizations.customInstructions`
    instead): an array of instructions to customize the translation behavior.
    Up to 10 custom instructions can be specified, each with a maximum of 300 characters.
    Important: The target language must be `de`, `en`, `es`, `fr`, `it`, `ja`, `ko`, `zh`
    or any variants of these languages.
    Note: Any request with the `customInstructions` parameter enabled will use 
    the `quality_optimized` model type as the default. Requests combining 
    `customInstructions` and `modelType: latency_optimized` will be rejected.
-   `modelType`: specifies the type of translation model to use, options are:
    - `'quality_optimized'`: use a translation model that maximizes translation
      quality, at the cost of response time. This option may be unavailable for
      some language pairs.
    - `'prefer_quality_optimized'`: use the highest-quality translation model 
      for the given language pair.
    - `'latency_optimized'`: use a translation model that minimizes response
      time, at the cost of translation quality.
-   `tagHandling`: type of tags to parse before translation, options are `'html'`
    and `'xml'`.
-   `tagHandlingVersion`: specifies which version of the tag handling algorithm to use.
    Options are `v1` and `v2`.

`formality`, `splitSentences`, `modelType`, `tagHandling` and `tagHandlingVersion`
also accept any other string, which is sent to the API unchanged; this allows values
the API adds later to be used without a library update.

The following options are only used if `tagHandling` is `'xml'`:

-   `outlineDetection`: specify `false` to disable automatic tag detection,
    default is `true`.
-   `splittingTags`: list of XML tags that should be used to split text into
    sentences. Tags may be specified as an array of strings (`['tag1', 'tag2']`),
    or a comma-separated list of strings (`'tag1,tag2'`). The default is an empty
    list.
-   `nonSplittingTags`: list of XML tags that should not be used to split text
    into sentences. Format and default are the same as for `splittingTags`.
-   `ignoreTags`: list of XML tags that containing content that should not be
    translated. Format and default are the same as for `splittingTags`.
-   `extraBodyParameters`: Extra body parameters to be passed along with the
    HTTP request, for example `{ param: 'value', show_billed_characters: false }`.
    Text translation sends a JSON body, and each value keeps its JSON type (string,
    boolean, number, array or object). The API does not convert strings, so pass a
    boolean, number or array for a field it types that way (`outline_detection: false`,
    not `'0'`). A `null` value is sent as JSON `null`; `undefined` is ignored.
    In a document upload (multipart), strings are sent as given, arrays comma-joined,
    booleans as `true`/`false`, numbers as decimal strings and other objects as JSON,
    and a `null` value removes the parameter.
    Note: Extra body parameters replace parameters of the same name set by the library
    (such as `target_lang`, `source_lang`, `split_sentences`, etc.). This is primarily useful for testing or
    accessing beta features.


### Translating documents

To translate documents, call `translateDocument()`. The first and second
arguments are the input and output files. These arguments accept strings
containing file paths, or Streams or FileHandles opened for reading/writing. The
input file may also be given as a Buffer containing the file data. Note that if
the input file is not given as a file path, then the `filename` option is
required.

The third and fourth arguments are the source and target language codes, and
they work exactly the same as when translating text with `translateText()`.

The last argument to `translateDocument()` is optional, and specifies extra
translation options, see
[Document translation options](#document-translation-options) below.

```javascript
// Translate a formal document from English to German:
try {
    await deeplClient.translateDocument(
        'Instruction Manual.docx',
        'Bedienungsanleitung.docx',
        'en',
        'de',
        { formality: 'more' },
    );
} catch (error) {
    // If the error occurs after the document was already uploaded,
    // documentHandle will contain the document ID and key
    if (error.documentHandle) {
        const handle = error.documentHandle;
        console.log(`Document ID: ${handle.documentId}, ` + `Document key: ${handle.documentKey}`);
    } else {
        console.log(`Error occurred during document upload: ${error}`);
    }
}
```

An input file path that does not exist rejects with an `ArgumentError` before
any request is sent; so does `translateDocumentUpload()`. An existing input file
that cannot be read (for example a directory or a file without read permission)
rejects with a `DocumentTranslationError` holding the Node error in `error`, and
`translateDocumentUpload()` rejects with the Node error itself.
An existing file at the output path, or an output directory that is missing or
not writable, rejects with a `DocumentTranslationError` (the Node error in
`error`) before any request is sent. Every other failure also rejects with a
`DocumentTranslationError` whose `error` property holds the cause; its `httpStatusCode` and `shouldRetry` are copied from the cause when
that is a `DeepLError`.

`translateDocument()` wraps multiple API calls: uploading, polling status until
the translation is complete, and downloading. If your application needs to
execute these steps individually, you can instead use the following functions
directly:

-   `translateDocumentUpload()`, which resolves with a `DocumentHandle`,
-   `translateDocumentGetStatus()`, or `translateDocumentWaitUntilDone()` to poll
    the status every 5 seconds until the translation is done; it resolves with
    the final `DocumentStatus` and rejects with a `DeepLError` if the
    translation fails. Pass `{ timeoutMs }` as its second argument to reject with a
    `DeepLError` once that many milliseconds have passed. A status this library
    does not know keeps it polling; pass `timeoutMs` to bound the wait, and
-   `translateDocumentDownload()`, which rejects with a `DocumentNotReadyError`
    if the translation is not done yet. Given an output file path, it creates the
    file before sending the request, so an existing file rejects at once; if the
    connection fails mid-download it rejects with a `ConnectionError` and removes
    the partial file.

A `DocumentStatus` has `documentId`, `status` (`'queued'`, `'translating'`,
`'done'` or `'error'`), `secondsRemaining`, `billedCharacters` and
`errorMessage`. `done()` is true when the status is `'done'`; `ok()` is true
unless the status is `'error'`, so the polling methods keep waiting through
statuses this library does not know.

#### Document translation options

-   `formality`: same as in [Text translation options](#text-translation-options).
-   `glossary`: same as in [Text translation options](#text-translation-options).
    Requires `sourceLang` to be set.
-   `glossaryIds`: same as in [Text translation options](#text-translation-options).
    Requires `sourceLang` to be set.
-   `styleRule`: same as in [Text translation options](#text-translation-options).
-   `styleProfile`: same as in [Text translation options](#text-translation-options),
    except that for documents it cannot be combined with `glossary`, `glossaryIds`,
    `styleRule`, `translationMemory`, `translationMemoryIds`,
    `translationMemoryThreshold` or `customInstructions`; the API rejects such
    requests. A style profile that does not exist fails the translation with a
    `DocumentTranslationError` whose message contains `Style profile not found.`.
-   `translationMemory`: same as in [Text translation options](#text-translation-options).
-   `translationMemoryIds`: up to 5 translation memories to use with translation,
    as IDs or `TranslationMemoryInfo` objects as returned by
    `listTranslationMemories()`. Each segment is compared against all of them and
    the best match is applied; the order sets no priority. The API leaves out
    translation memories that it cannot use, without an error. Cannot be combined
    with `translationMemory` or `styleProfile`; the API rejects such requests.
-   `translationMemoryThreshold`: a number from 0 to 100 that specifies the
    minimum matching percentage for translation memory matches. Requires
    `translationMemory` or a non-empty `translationMemoryIds`, and applies to every
    listed translation memory.
-   `customInstructions`: up to 10 instructions, each with up to 300 characters, to
    customize the translation behavior, for example
    `['Use a friendly, diplomatic tone']`. Cannot be combined with `styleProfile`;
    the API rejects such requests.
-   `filename`: file name sent with the upload; its extension determines the
    document type. Required if the input file is not provided as file path. For a
    file path it defaults to the path's base name; set it when the path lacks the
    right extension, for example `filename: 'report.docx'` for a temporary file.
-   `outputFormat`: file extension of the desired format of the translated
    document, for example `'docx'`. If unspecified, the translated document has
    the same format as the input document.
-   `enableWatermark`: set to `true` to add a "Translated by DeepL" watermark to
    the translated document. Only supported for `docx` and `pdf` output; for
    other output formats the API ignores this option.
-   `timeoutMs`: used by `translateDocument()` only, not sent to the API. Maximum
    time in milliseconds to wait for the translation between upload and
    download; when it expires, `translateDocument()` rejects with a
    `DocumentTranslationError`. By default it waits without limit. A status this
    library does not know keeps it polling; pass `timeoutMs` to bound the wait.
-   `extraBodyParameters`: same as in [Text translation options](#text-translation-options).


### Glossaries

Glossaries allow you to customize your translations using defined terms.
Multiple glossaries can be stored with your account, each with a user-specified
name and a uniquely-assigned ID.

#### v2 versus v3 glossary APIs

The newest version of the glossary APIs are the `/v3` endpoints, allowing both
editing functionality plus support for multilingual glossaries. New methods and
objects have been created to support interacting with these new glossaries. 
Due to this  new functionality, users are recommended to utilize these 
multilingual glossary methods. However, to continue using the `v2` glossary API 
endpoints, please continue to use the existing `DeepLClient` methods for them
(e.g. `createGlossary()`, `getGlossary()`, etc).

To migrate to use the new multilingual glossary methods from the current 
monolingual glossary methods, please refer to 
[this migration guide](upgrading_to_multilingual_glossaries.md).

The following sections describe how to interact with multilingual glossaries 
using the new functionality:

You can create a multi-lingual glossary with your desired terms and name using
`createMultilingualGlossary()`. Glossaries created via the /v3 endpoints can now 
support multiple source-target language pairs. Note: Glossaries are only 
supported for some language pairs, check the
[DeepL API documentation][api-docs] for more information.

```javascript
// Create a glossary with an English to German dictionary containing two terms:
const entries = new deepl.GlossaryEntries({ entries: { artist: 'Maler', prize: 'Gewinn' } });
const glossaryEnToDe = await deeplClient.createMultilingualGlossary('My glossary', [{sourceLangCode: 'en', targetLangCode: 'de', entries: entries}]);
```

A dictionary with an empty `sourceLangCode` or `targetLangCode` throws
an `ArgumentError` and sends no request.

Glossary terms are trimmed of leading and trailing whitespace and then
validated before any request: a term that is empty after trimming or contains a
control character such as a newline throws an `ArgumentError`. The trimmed terms are
sent.

You can also upload a glossary downloaded from the DeepL website using
`createMultilingualGlossaryFromCsv()`. Instead of supplying the entries as a dictionary,
provide the CSV content as a string.

```javascript
const fs = require('fs').promises;
const filePath = '/path/to/glossary_file.csv';
let csvContent = '';
try {
    csvContent = await fs.readFile(filePath, 'utf-8');
} catch (error) {
    console.error(`Error reading file at ${filePath}:`, error);
    throw error;
}
const glossaryEnToDe = await deeplClient.createMultilingualGlossaryFromCsv('My glossary', 'en', 'de', csvContent);
```

The [API documentation][api-docs-csv-format] explains the expected CSV format in
detail.

Functions to get, list, and delete stored glossaries are also provided.

```javascript
// Find details about the glossary named 'My glossary'
const glossaries = await deeplClient.listMultilingualGlossaries();
const glossary = glossaries.find((glossary) => glossary.name == 'My glossary');
console.log(`Glossary ID: ${glossary.glossaryId}`);
for (const glossaryDict of glossary.dictionaries) {
    console.log(`Contains dictionary, source: ${glossaryDict.sourceLangCode}, target: ${glossaryDict.targetLangCode}, with ${glossaryDict.entryCount} entries.`);
}
```

To use a glossary when translating text and documents, include the ID
(or `MultilingualGlossaryInfo` object returned by `listMultilingualGlossaries()` or `createMultilingualGlossary()`) in
the function call. The glossary needs a dictionary for the source and target
languages. For text translation, `sourceLang` may be `null`: DeepL detects the
source language and uses the dictionary for the detected language pair, and the
request fails if the glossary has none. Document translation with a glossary
requires `sourceLang`.

```javascript
const resultWithGlossary = await deeplClient.translateText(
    'The artist was awarded a prize.',
    'en',
    'de',
    { customizations: { glossaryIds: [glossary] } },
);
console.log(resultWithGlossary.text); // 'Der Maler wurde mit einem Gewinn ausgezeichnet.'
// Without using a glossary would give:  'Der Künstler wurde mit einem Preis ausgezeichnet.'
```

#### Getting, listing, and deleting stored glossaries

Functions to get, list, and delete stored glossaries are also provided:

- `getMultilingualGlossary()` takes a glossary ID or `MultilingualGlossaryInfo`
  object and returns a 
  `Promise<MultilingualGlossaryInfo>` object for a stored glossary, or raises an
  exception if no such glossary is found.
- `listMultilingualGlossaries()` returns a promise of a list of `MultilingualGlossaryInfo` objects
  corresponding to all of your stored glossaries.
- `deleteMultilingualGlossary()` takes a glossary ID or `MultilingualGlossaryInfo` 
  object and deletes the stored glossary from the server, or raises an 
  exception if no such glossary is found.
- `deleteMultilingualGlossaryDictionary()` takes a glossary ID or `MultilingualGlossaryInfo`
  object to identify the glossary, plus the source and target language codes of the
  dictionary, and deletes the stored dictionary from the server, or raises an
  exception if no such glossary dictionary is found.

```javascript
const glossaryDicts = [{sourceLangCode: 'en', targetLangCode: 'de', entries: new deepl.GlossaryEntries({ entries: {'hello': 'hallo'}})}, {sourceLangCode: 'de', targetLangCode: 'en', entries: new deepl.GlossaryEntries({ entries: {'hallo': 'hello'}})}];
const createdGlossary = await deeplClient.createMultilingualGlossary('My Glossary', glossaryDicts);
const glossaries = await deeplClient.listMultilingualGlossaries();

// Delete a dictionary in a glossary
await deeplClient.deleteMultilingualGlossaryDictionary(createdGlossary, 'de', 'en');

// Delete a glossary by name
for (const glossary of glossaries) {
  if (glossary.name === "Old glossary") {
    await deeplClient.deleteMultilingualGlossary(glossary);
  }
}
```

#### Listing entries in a stored glossary

The `MultilingualGlossaryInfo` object does not contain the glossary entries, but
instead only the number of entries in the `entryCount` property.

To list the entries contained within a stored glossary, use
`getMultilingualGlossaryDictionaryEntries()` providing either the `MultilingualGlossaryInfo` object or glossary
ID and the source and target language pair:

```javascript
const entriesObj = await deeplClient.getMultilingualGlossaryDictionaryEntries(createdGlossary, 'en', 'de');
console.log(entriesObj.entries.toTsv()); // 'hello\thallo'
```

#### Editing a glossary

Functions to edit stored glossaries are also provided:

- `updateMultilingualGlossary()` takes a glossary ID or `MultilingualGlossaryInfo`
  object and an optional `UpdateMultilingualGlossaryOptions` with `name` and
  `dictionaries`, and changes the name and merges the dictionaries in one request.
  Only the fields that are set are sent. The methods below are shortcuts for one
  field.
- `updateMultilingualGlossaryDictionary()` takes a glossary ID or `MultilingualGlossaryInfo`
  object, plus a source language, target language, and a dictionary of entries.
  It will then either update the list of entries for that dictionary (either
  inserting new entries or replacing the target phrase for any existing
  entries) or will insert a new glossary dictionary if that language pair is
  not currently in the stored glossary.
- `replaceMultilingualGlossaryDictionary()` takes a glossary ID or `MultilingualGlossaryInfo`
  object, plus a source language, target language, and a dictionary of entries.
  It will then either set the entries to the parameter value, completely
  replacing any pre-existing entries for that language pair.
- `updateMultilingualGlossaryName()` takes a glossary ID or `MultilingualGlossaryInfo`
  object, plus the new name of the glossary.
- `updateMultilingualGlossaryDictionaryFromCsv()` and
  `replaceMultilingualGlossaryDictionaryFromCsv()` take a glossary ID or
  `MultilingualGlossaryInfo` object, a source language, target language and the
  entries as CSV content.

Every method that takes a glossary accepts its ID or a `MultilingualGlossaryInfo`
object. The methods that send a request body (`createMultilingualGlossary()`,
`createMultilingualGlossaryFromCsv()`, `updateMultilingualGlossary()`, the
`updateMultilingualGlossary*()` shortcuts and `replaceMultilingualGlossaryDictionary*()`)
take an optional last `options` argument with `extraBodyParameters`: extra fields
added last to the request body, replacing fields of the same name.

```javascript
const glossaryDicts = [{sourceLangCode: 'en', targetLangCode: 'de', entries: new deepl.GlossaryEntries({ entries: {"artist": "Maler", "hello": "guten tag"} })}];
const myGlossary = await deeplClient.createMultilingualGlossary('My Glossary', glossaryDicts);
const newDict = {sourceLangCode: 'en', targetLangCode: 'de', entries: new deepl.GlossaryEntries({ entries: {"hello": "hallo", "prize": "Gewinn"} })};
const updatedGlossary = await deeplClient.updateMultilingualGlossaryDictionary(myGlossary, newDict);
// Rename the glossary and merge entries in one request
await deeplClient.updateMultilingualGlossary(myGlossary, { name: 'My renamed glossary', dictionaries: [newDict] });

const entriesObj = await deeplClient.getMultilingualGlossaryDictionaryEntries(myGlossary, 'en', 'de');
console.log(entriesObj.entries.toTsv()); // 'artist\tMaler\nhello\thallo\nprize\tGewinn'
```

For examples for the other methods please see [this migration guide](upgrading_to_multilingual_glossaries.md)

### Spoken terms

Spoken terms collections improve the speech recognition of names, brands and other
terms. A collection has a name and one term list per language (for example `'en'`).
Terms are passed and returned as arrays of strings. Before sending, `createSpokenTerms()`,
`updateSpokenTerms()` and `replaceSpokenTermsList()` trim each term and check it like a
glossary term: an empty or whitespace-only term or one containing a control character such
as a newline throws an `ArgumentError` and sends no request; valid terms are sent trimmed. An empty language of a term list, or passed to
`getSpokenTermsEntries()` or `deleteSpokenTermsList()`, throws an `ArgumentError` too. The API validates the rest (for example, at most 300
characters per list) and rejects invalid terms with a `DeepLError`.

Every method that takes a collection accepts its ID or a `SpokenTerms` object.
`createSpokenTerms()`, `updateSpokenTerms()` and `replaceSpokenTermsList()` take an optional
last `options` argument (`CreateSpokenTermsOptions`, `UpdateSpokenTermsOptions` and
`ReplaceSpokenTermsListOptions`) with `extraBodyParameters`: extra fields added last to the
JSON request body, replacing fields of the same name. `UpdateSpokenTermsOptions` also holds
`name` and `termLists`; only the fields that are set are sent.

```javascript
// Create a collection; returns a SpokenTerms object
const spokenTerms = await deeplClient.createSpokenTerms('My terms', [
    { lang: 'en', entries: ['DeepL', 'webhook'] },
]);
console.log(spokenTerms.spokenTermsId, spokenTerms.name, spokenTerms.creationTime);
console.log(spokenTerms.termLists); // [{ lang: 'en', entryCount: 2 }]

// List all collections, or retrieve one; neither includes the terms
const allSpokenTerms = await deeplClient.listSpokenTerms();
const fetched = await deeplClient.getSpokenTerms(spokenTerms.spokenTermsId);

// Rename the collection and/or merge terms into existing term lists
await deeplClient.updateSpokenTerms(spokenTerms, {
    name: 'My renamed terms',
    termLists: [{ lang: 'en', entries: ['authentication'] }],
});

// Read the terms of one language
const entries = await deeplClient.getSpokenTermsEntries(spokenTerms, 'en');
console.log(entries.entries); // ['DeepL', 'authentication', 'webhook']

// Replace the term list of one language, or add it if the language is new;
// returns a SpokenTermsList
const termList = await deeplClient.replaceSpokenTermsList(spokenTerms, {
    lang: 'de',
    entries: ['Schnittstelle'],
});
console.log(termList); // { lang: 'de', entryCount: 1 }

// Delete the term list of one language, then the whole collection
await deeplClient.deleteSpokenTermsList(spokenTerms, 'de');
await deeplClient.deleteSpokenTerms(spokenTerms);
```

### Style Rules

Style rules allow you to customize your translations using a managed, shared list
of rules for style, formatting, and more. Multiple style rules can be stored with 
your account, each with a user-specified name and a uniquely-assigned ID.

#### Creating a style rule

Use `createStyleRule()` to create a new style rule with a name and language
code. You can optionally provide `configuredRules` and `customInstructions`,
using the API's names: `configuredRules` is sent as given as `configured_rules`
(the same shape `updateStyleRuleConfiguredRules()` takes, e.g.
`{ dates_and_times: { calendar_era: 'use_bc_and_ad' } }`), and
`customInstructions` as `custom_instructions`, an array of objects with
`label`, `prompt` and an optional `source_language` (an empty `source_language`
throws an `ArgumentError`).

```javascript
const rule = await deeplClient.createStyleRule('My Style Rule', 'en');
console.log(`Created: ${rule.name} (${rule.styleId})`);

const configured = await deeplClient.createStyleRule(
    'Formal English',
    'en',
    { dates_and_times: { calendar_era: 'use_bc_and_ad' } },
    [{ label: 'Formal tone', prompt: 'Always use formal language', source_language: 'de' }],
);
```

Every method that takes a style rule accepts its ID or a `StyleRuleInfo`
object, and every method that takes a custom instruction accepts its ID or a
`CustomInstruction` object, for example `deleteStyleRule(rule)`.

The methods that send a request body (`createStyleRule()`,
`updateStyleRuleName()`, `updateStyleRuleConfiguredRules()`,
`createStyleRuleCustomInstruction()` and `updateStyleRuleCustomInstruction()`)
take an optional last `options` argument (`CreateStyleRuleOptions`,
`UpdateStyleRuleNameOptions`, `UpdateStyleRuleConfiguredRulesOptions`,
`CreateStyleRuleCustomInstructionOptions`, `UpdateStyleRuleCustomInstructionOptions`)
with `extraBodyParameters`: extra fields added to the JSON body after the
library-set ones.

```javascript
await deeplClient.updateStyleRuleName(rule, 'New Name', {
    extraBodyParameters: { some_new_field: 'value' },
});
```

#### Retrieving and listing style rules

Use `getStyleRule()` to retrieve a single style rule by ID, or
`getAllStyleRules()` to list all style rules.

`getAllStyleRules()` returns a list of `StyleRuleInfo` objects
corresponding to all of your stored style rules. The method accepts optional
parameters: `page` (page number for pagination, 0-indexed), `pageSize` (number
of items per page), and `detailed`. When `true`, the response includes
`configuredRules` and `customInstructions` for each style rule. When `false`
(default), these fields are omitted for faster responses. `configuredRules` is
returned as the API sends it: a map from category to a map from rule to its
setting, with the API's snake_case names (the same shape `createStyleRule()`
and `updateStyleRuleConfiguredRules()` take).

```javascript
// Get a single style rule by ID
const rule = await deeplClient.getStyleRule('YOUR_STYLE_ID');
console.log(`${rule.name} (${rule.language})`);

// List all style rules
const styleRules = await deeplClient.getAllStyleRules();
for (const r of styleRules) {
    console.log(`${r.name} (${r.styleId})`);
}

// List with detailed configuration
const detailed = await deeplClient.getAllStyleRules(undefined, undefined, true);
for (const r of detailed) {
    if (r.configuredRules) {
        console.log(`  Number formatting: ${JSON.stringify(r.configuredRules.numbers)}`);
    }
}
```

#### Updating a style rule

Use `updateStyleRuleName()` to rename a style rule, and
`updateStyleRuleConfiguredRules()` to update its configured rules.

```javascript
// Update the name
const updated = await deeplClient.updateStyleRuleName('YOUR_STYLE_ID', 'New Name');

// Update configured rules
const updatedRules = await deeplClient.updateStyleRuleConfiguredRules(
    'YOUR_STYLE_ID',
    { dates_and_times: { calendar_era: 'use_bc_and_ad' } },
);
```

#### Managing custom instructions

Custom instructions allow you to add free-text prompts to a style rule. Use
`createStyleRuleCustomInstruction()`, `getStyleRuleCustomInstruction()`,
`updateStyleRuleCustomInstruction()`, and
`deleteStyleRuleCustomInstruction()` to manage them. The create and update
methods take the label, the prompt and an optional source language code; an
empty string throws an `ArgumentError`, and `null` or omitting it leaves it unset.

```javascript
// Create a custom instruction
const instruction = await deeplClient.createStyleRuleCustomInstruction(
    'YOUR_STYLE_ID', 'Formal tone', 'Always use formal language', 'de');
console.log(`Created instruction: ${instruction.id}`);

// Get a custom instruction, passing the objects instead of the IDs
const fetched = await deeplClient.getStyleRuleCustomInstruction(rule, instruction);

// Update a custom instruction
const updated = await deeplClient.updateStyleRuleCustomInstruction(
    'YOUR_STYLE_ID', instruction, 'Updated label', 'Use very formal language');

// Delete a custom instruction
await deeplClient.deleteStyleRuleCustomInstruction(
    'YOUR_STYLE_ID', instruction);
```

#### Deleting a style rule

Use `deleteStyleRule()` to delete a style rule by ID.

```javascript
await deeplClient.deleteStyleRule('YOUR_STYLE_ID');
```

### Style profiles

A style profile is a named set of linked glossaries, style rule lists and translation
memories, with an optional description and industry. Every method that takes a style
profile accepts its ID or a `StyleProfile` object.

`createStyleProfile()` takes `CreateStyleProfileOptions` and `updateStyleProfile()`
takes `UpdateStyleProfileOptions` (optional; the same options plus `name`):

-   `description`, `industry`: free-text description and industry.
-   `glossaryIds`, `styleRuleIds`, `translationMemoryIds`: the components to link, each
    given as its ID or as the object returned by the SDK (`GlossaryInfo` or
    `MultilingualGlossaryInfo`, `StyleRuleInfo`, `TranslationMemoryInfo`). Glossaries
    are listed highest priority first. The IDs are sent as given; the API rejects
    invalid ones.
-   `glossaryPriorityOrderEnabled`: whether the order of `glossaryIds` sets the
    priority of the glossaries.
-   `extraBodyParameters`: extra fields added to the JSON request body, replacing
    fields with the same key.

Options left `undefined` are not sent. When updating, they are not changed; an empty
string `''` clears `description` or `industry`, and an ID array replaces the linked
components of that kind in full, so an empty array `[]` unlinks all of them.

```javascript
// Create a style profile with only a name; the component ID arrays are empty
const minimal = await deeplClient.createStyleProfile('My profile');

// Create a style profile linking components
const styleProfile = await deeplClient.createStyleProfile('Legal, German', {
    description: 'Contract wording for the German market.',
    industry: 'Legal',
    glossaryIds: ['YOUR_GLOSSARY_ID', myGlossaryInfo],
    styleRuleIds: ['YOUR_STYLE_ID'],
    translationMemoryIds: ['YOUR_TRANSLATION_MEMORY_ID'],
    glossaryPriorityOrderEnabled: true,
});
console.log(styleProfile.styleProfileId, styleProfile.name, styleProfile.styleRuleIds);

// Retrieve a style profile
const fetched = await deeplClient.getStyleProfile(styleProfile.styleProfileId);

// List style profiles page by page: page is 0-indexed, pageSize defaults to 10 (max 100)
const firstPage = await deeplClient.listStyleProfiles();
const secondPage = await deeplClient.listStyleProfiles(1, 100);

// Rename, clear the description and unlink all style rule lists; other fields stay unchanged
const updated = await deeplClient.updateStyleProfile(styleProfile, {
    name: 'Legal, German (v2)',
    description: '',
    styleRuleIds: [],
});
console.log(updated.description); // undefined

// Delete the style profile; the linked components are not deleted
await deeplClient.deleteStyleProfile(styleProfile);
```

To translate with a style profile, pass it as the `styleProfile` option of text or
document translation:

```javascript
const result = await deeplClient.translateText('The artist is here.', null, 'de', {
    styleProfile: 'YOUR_STYLE_PROFILE_ID',
});
await deeplClient.translateDocument('input.docx', 'output.docx', null, 'de', {
    styleProfile: styleProfile,
});
```

### Translation Memories

Translation memories store and reuse previously created translations, helping to
maintain consistency and reduce translation costs by leveraging past work.

#### Listing translation memories

Use `listTranslationMemories()` to list available translation memories
associated with your account.

```javascript
const translationMemories = await deeplClient.listTranslationMemories();
for (const tm of translationMemories) {
    console.log(`${tm.name} (${tm.translationMemoryId})`);
}
```

#### Retrieving a translation memory

Use `getTranslationMemory()` to retrieve a single translation memory. It accepts
either a translation memory ID or a `TranslationMemoryInfo` object.

```javascript
const tm = await deeplClient.getTranslationMemory('YOUR_TM_ID');
console.log(`${tm.name}: ${tm.segmentCount} segments, updated ${tm.updatedTime}`);
```

#### Listing the segments of a translation memory

`listTranslationMemorySegments()` returns one page of segments. Pagination is
cursor-based: omit `pageCursor` on the first call, then pass the previous
response's `nextPageCursor` until it is `undefined`. Optionally filter with
`filterText` (at least 2 characters, matched against both source and target
text) and `filterCaseSensitive`. Note that `segmentCount` is the
translation-memory total and is not reduced by the filter.

```javascript
let pageCursor = undefined;
do {
    const page = await deeplClient.listTranslationMemorySegments('YOUR_TM_ID', {
        pageSize: 50,
        pageCursor,
    });
    for (const segment of page.segments) {
        console.log(segment.sourceText);
        for (const target of segment.targets) {
            console.log(`  ${target.targetLanguage}: ${target.targetText}`);
        }
    }
    pageCursor = page.nextPageCursor;
} while (pageCursor);
```

#### Importing a translation memory

`importTranslationMemoryFromFilepath()` imports a TMX file as a new translation
memory: it creates the import job, uploads the file, and waits for processing to
finish. The returned job carries the ID of the new translation memory.

```javascript
const job = await deeplClient.importTranslationMemoryFromFilepath('/path/to/legal.tmx', {
    displayName: 'Legal TM',
    timeoutMs: 300000,
});
console.log(`Created translation memory ${job.result?.translationMemoryId}`);
console.log(`Skipped segments: ${job.result?.skippedSegmentCount}`);
```

The input may also be a `Buffer` or `ReadStream`; then pass the `fileName`
option (otherwise `displayName` is used as the file name). The options
(`ImportTranslationMemoryOptions`) are:

-   `displayName`: name of the new translation memory; defaults to the file name.
-   `contentType`: MIME type of the file; defaults to `'application/xml'`.
-   `fileName`: file name sent to the API; defaults to the base name of the path.
-   `timeoutMs`: maximum time to wait for the import, in milliseconds.
-   `extraBodyParameters`: extra fields added last to the JSON request body.

A file path is read before any request is sent; a missing file rejects with an
`ArgumentError`. Every other failure rejects with a `TranslationMemoryJobError`
(see below), including a read failure (e.g. a directory), a failed upload and a
job that fails or times out.

The three steps are also available separately, for example to upload the file
yourself or to poll for progress. `createTranslationMemoryImport()` returns an
upload URL that the file must be uploaded to, then `getTranslationMemoryJob()`
reports the status.

```javascript
const fileBuffer = await fs.promises.readFile('/path/to/legal.tmx');
const created = await deeplClient.createTranslationMemoryImport('legal.tmx', fileBuffer.length, {
    displayName: 'Legal TM',
});
await deeplClient.uploadTranslationMemoryFile(created, fileBuffer);

const job = await deeplClient.waitUntilTranslationMemoryJobDone(created.jobId, {
    timeoutMs: 300000,
});
```

`createTranslationMemoryImport()` accepts `CreateTranslationMemoryImportOptions`:
`contentType`, `displayName` and `extraBodyParameters`.

`getTranslationMemoryJob()` and `waitUntilTranslationMemoryJobDone()` accept the
job ID or a `TranslationMemoryJob`. `waitUntilTranslationMemoryJobDone()` takes
`WaitOptions` (`{ timeoutMs }`) or the timeout in milliseconds as a number,
resolves with the job once its status is `'completed'`, and rejects with a
`DeepLError` carrying the job's error message if it fails or expires.

A `TranslationMemoryJob` has `result` (the single entry of `results`), `status`
(the status of `result`), `done()` (true once the status is `'completed'`) and
`ok()` (false once the status is `'failed'` or `'expired'`, true while the job
is in progress). `status` may also be a status this library does not know.

The job status is `'awaiting_input'` until the file is uploaded, and stays
`'awaiting_input'` for a while afterwards because the API detects the upload
asynchronously. `waitUntilTranslationMemoryJobDone()` polls through that status
like any other status that is not final, including statuses it does not know.
A job whose file is never uploaded does not finish on its own, so pass a
timeout when that is a possibility.

#### Exporting a translation memory

`exportTranslationMemoryToFilepath()` exports a translation memory to a TMX file:
it creates the export job, waits for it to finish, and writes the result.

```javascript
const job = await deeplClient.exportTranslationMemoryToFilepath(
    'YOUR_TM_ID',
    '/path/to/exported.tmx',
);
```

The output file must not exist yet and its directory must be writable; both are
checked before the export job is created. Every failure rejects with a
`TranslationMemoryJobError`.

`importTranslationMemoryFromFilepath()` and `exportTranslationMemoryToFilepath()`
wrap their failures in a `TranslationMemoryJobError`, like
`DocumentTranslationError` for `translateDocument()`. Its `error` property holds
the cause (a `DeepLError` or a Node error), and `httpStatusCode` and
`shouldRetry` are copied from the cause when it is a `DeepLError`. Its `jobId`
property is set as soon as the job was created, and its `job` property holds the
last job status the helper fetched (undefined before the first status check, for
example when the upload of an import fails). Pass `error.jobId` to
`waitUntilTranslationMemoryJobDone()` or `getTranslationMemoryJob()` to resume.

```javascript
try {
    await deeplClient.exportTranslationMemoryToFilepath('YOUR_TM_ID', '/path/to/exported.tmx');
} catch (error) {
    if (error instanceof deepl.TranslationMemoryJobError && error.jobId) {
        console.log(`Export job ${error.jobId} failed: ${error.message}`);
    }
}
```

Errors from the pre-signed upload and download URLs, which are not part of the
DeepL API, are thrown as a plain `DeepLError` carrying `httpStatusCode`, with
`shouldRetry` true for HTTP 429 and 5xx.

As with import, the individual steps are available separately. Note that the API
may reuse a previously completed export of an unchanged translation memory,
indicated by `reusedExisting`.

```javascript
const created = await deeplClient.createTranslationMemoryExport('YOUR_TM_ID');
const job = await deeplClient.waitUntilTranslationMemoryJobDone(created.jobId, {
    timeoutMs: 300000,
});
await deeplClient.downloadTranslationMemoryExport(job, '/path/to/exported.tmx');
```

`downloadTranslationMemoryExport()` rejects with a `DeepLError` for a job
without download URL, and with the Node error (e.g. `EEXIST`) when the output
file exists or cannot be created (checked before any request) or writing it
fails.

#### Deleting a translation memory

Use `deleteTranslationMemory()` to delete a translation memory.

```javascript
await deeplClient.deleteTranslationMemory('YOUR_TM_ID');
```

#### Using a translation memory in translations

Pass translation memories in `customizations.translationMemories` to
`translateText()` to apply them during translation. For each, you can provide
either the translation memory ID as a string, or a `TranslationMemoryInfo` object
returned by `listTranslationMemories()`. Optionally, use `threshold` to control
the minimum similarity for matches.

```typescript
// Using a translation memory ID
const result = await deeplClient.translateText(
    'Hello, world!',
    'en',
    'de',
    { customizations: { translationMemories: [{ translationMemory: 'YOUR_TM_ID' }] } },
);
```

```typescript
// Using a TranslationMemoryInfo object with a similarity threshold
const translationMemories = await deeplClient.listTranslationMemories();
const result = await deeplClient.translateText(
    'Hello, world!',
    'en',
    'de',
    {
        customizations: {
            translationMemories: [{ translationMemory: translationMemories[0], threshold: 80 }],
        },
    },
);
```

### Example documents

Example documents are sample documents whose style the translation follows. Only
fully imported documents exist; their content cannot be retrieved.

#### Importing an example document

`importExampleDocumentFromFilepath()` imports a file as a new example document:
it creates the import job, uploads the file, and waits for processing to finish.
The file extension decides how the file is read (txt, docx, pptx, xlsx,
htm/html, md, srt, xlf/xliff, pdf). The returned job carries the ID of the new
example document as `exampleDocumentId`.

```javascript
const job = await deeplClient.importExampleDocumentFromFilepath('/path/to/newsletter.txt', {
    displayName: 'Member newsletter',
    timeoutMs: 300000,
});
console.log(`Created example document ${job.exampleDocumentId}`);
```

The input may also be a `Buffer` or `ReadStream`; then pass the `fileName`
option (otherwise `displayName` is used as the file name). The options
(`ImportExampleDocumentOptions`) are:

-   `displayName`: name of the new example document; defaults to the file name.
-   `contentType`: MIME type of the file; not declared when unset, and the file
    is then uploaded as `'application/octet-stream'`.
-   `fileName`: file name sent to the API; defaults to the base name of the path.
-   `timeoutMs`: maximum time to wait for the import, in milliseconds.
-   `extraBodyParameters`: extra fields added last to the JSON request body.

A file path is read before any request is sent; a missing file rejects with an
`ArgumentError`. Every other failure rejects with an `ExampleDocumentJobError`,
which carries `error`, `jobId` and `job` exactly as `TranslationMemoryJobError`
does (see [Importing a translation memory](#importing-a-translation-memory)).

The three steps are also available separately: `createExampleDocumentImport()`
(options `contentType`, `displayName` and `extraBodyParameters`) returns the
upload URL, `uploadExampleDocumentFile()` uploads the file to it, and
`getExampleDocumentJob()` and `waitUntilExampleDocumentJobDone()` report the
status. They behave like their translation memory counterparts.

```javascript
const fileBuffer = await fs.promises.readFile('/path/to/newsletter.txt');
const created = await deeplClient.createExampleDocumentImport('newsletter.txt', fileBuffer.length, {
    displayName: 'Member newsletter',
});
await deeplClient.uploadExampleDocumentFile(created, fileBuffer);
const job = await deeplClient.waitUntilExampleDocumentJobDone(created.jobId, {
    timeoutMs: 300000,
});
```

An `ExampleDocumentJob` has `result`, `status`, `exampleDocumentId`, `done()`
and `ok()`. A completed result also has `skippedChunkCount`, the number of
chunks the import skipped; a non-zero count does not mean the import failed.

#### Listing, retrieving and deleting example documents

`listExampleDocuments()` returns one page of example documents, newest first;
pass `page` (0-indexed) and `pageSize` to page through them.
`getExampleDocument()` and `deleteExampleDocument()` accept an example document
ID or an `ExampleDocumentInfo` object. Deleting an already deleted document
succeeds.

```javascript
const documents = await deeplClient.listExampleDocuments(0, 25);
for (const document of documents) {
    console.log(`${document.name} (${document.exampleDocumentId}, ${document.sourceLanguage})`);
}
const document = await deeplClient.getExampleDocument('YOUR_EXAMPLE_DOCUMENT_ID');
await deeplClient.deleteExampleDocument(document);
```

#### Using an example document in translations

Pass example documents in `customizations.exampleDocumentIds` to
`translateText()`, as IDs or `ExampleDocumentInfo` objects.

```typescript
const document = await deeplClient.getExampleDocument('YOUR_EXAMPLE_DOCUMENT_ID');
const result = await deeplClient.translateText('Hello, world!', 'en', 'de', {
    customizations: { exampleDocumentIds: [document] },
});
```

### Checking account usage

To check account usage, use the `getUsage()` function.

The returned `Usage` object contains `character`, the account's character
usage. It has `count` and `limit` properties giving the amount used and maximum
amount respectively, and the `limitReached()` function that checks if the usage
has reached the limit. The top level `Usage` object has the
`anyCharacterLimitReached()` function, which returns true if the account's
character limit (`character`) or this API key's character limit
(`apiKeyCharacter`) is reached.

For API Pro accounts, the `Usage` object also contains:

- `apiKeyCharacter`: characters translated with this API key, as opposed to
  `character`, which covers the whole account.
- `speechToTextMinutes` and `speechToSpeechMinutes`: speech usage in minutes.
- `startTime` and `endTime`: the current billing period, as `Date` objects.
- `products`: an array of per-product usage, each with `productType` (for
  example `'translate'`, `'write'`, `'speechToText'`), `billingUnit` (for
  example `'characters'`, `'minutes'`), `apiKeyUnitCount` (this API key) and
  `accountUnitCount` (the whole account). Each of these four fields is
  `undefined` when the API omits it.

These fields are `undefined` when the response does not contain them, for
example for API Free accounts. `anyCharacterLimitReached()` does not check
`speechToTextMinutes` or `speechToSpeechMinutes`; call their `limitReached()`
function yourself.

```javascript
const usage = await deeplClient.getUsage();
if (usage.anyCharacterLimitReached()) {
    console.log('Character limit reached.');
}
if (usage.character) {
    console.log(`Characters (account): ${usage.character.count} of ${usage.character.limit}`);
}
if (usage.apiKeyCharacter) {
    console.log(
        `Characters (this API key): ${usage.apiKeyCharacter.count} of ${usage.apiKeyCharacter.limit}`,
    );
}
if (usage.startTime && usage.endTime) {
    console.log(`Billing period: ${usage.startTime.toISOString()} to ${usage.endTime.toISOString()}`);
}
for (const product of usage.products ?? []) {
    console.log(
        `${product.productType}: ${product.apiKeyUnitCount} ${product.billingUnit} (this API key), ` +
            `${product.accountUnitCount} ${product.billingUnit} (account)`,
    );
}
```

### Listing available languages

You can request the list of languages supported by DeepL Translator for text and
documents using the `getSourceLanguages()` and `getTargetLanguages()` functions.
They both return an array of `Language` objects.

The `name` property gives the name of the language in English, and the `code`
property gives the language code. The `supportsFormality` property only appears
for target languages, and is a `Boolean` indicating whether the target language
supports the optional `formality` parameter.

```javascript
const sourceLanguages = await deeplClient.getSourceLanguages();
for (let i = 0; i < sourceLanguages.length; i++) {
    const lang = sourceLanguages[i];
    console.log(`${lang.name} (${lang.code})`); // Example: 'English (en)'
}

const targetLanguages = await deeplClient.getTargetLanguages();
for (let i = 0; i < targetLanguages.length; i++) {
    const lang = targetLanguages[i];
    if (lang.supportsFormality) {
        console.log(`${lang.name} (${lang.code}) supports formality`);
        // Example: 'German (DE) supports formality'
    }
}
```

Glossaries are supported for a subset of language pairs. To retrieve those
languages use the `getGlossaryLanguagePairs()` function, which returns an array
of `GlossaryLanguagePair` objects. Each has `sourceLang` and `targetLang`
properties indicating that that pair of language codes is supported for
glossaries.

```javascript
const glossaryLanguages = await deeplClient.getGlossaryLanguagePairs();
for (let i = 0; i < glossaryLanguages.length; i++) {
    const languagePair = glossaryLanguages[i];
    console.log(`${languagePair.sourceLang} to ${languagePair.targetLang}`);
    // Example: 'en to de', 'de to en', etc.
}
```

`DeepLClient` can also query the languages of any DeepL API resource with
`getLanguagesForResource(resource, options?)`, which returns an array of
`LanguageSupport` objects with `code` (as returned by the API), `name`,
`status`, `usableAsSource`, `usableAsTarget` and `features`. The `resource` is
a `LanguageResourceName` such as `'translate_text'` or `'glossary'`; the
optional `include` option takes `LanguageInclude` values (`'beta'`,
`'external'`). Both also accept any other string, which is sent unchanged.

`getLanguageResources()` returns the resources as `LanguageResource` objects
with `name` and `features`, keyed by feature name. Each `ResourceFeature` has
`needsSourceSupport` and `needsTargetSupport`, which are `false` when the API
omits them.

```javascript
const languages = await deeplClient.getLanguagesForResource('glossary', { include: ['beta'] });
for (const lang of languages) {
    console.log(`${lang.name} (${lang.code}): source ${lang.usableAsSource}`);
}

const resources = await deeplClient.getLanguageResources();
for (const resource of resources) {
    for (const feature of Object.values(resource.features)) {
        console.log(`${resource.name}.${feature.name}: needs target ${feature.needsTargetSupport}`);
    }
}
```

### Admin API

The Admin API lets you manage the developer keys of your organization and
retrieve usage analytics. It requires an admin API key, which you can create in
the "Admin API Keys" tab of your DeepL account. Admin keys cannot be used for
translation; developer keys cannot access the Admin API.

Create a `DeepLAdminClient` with your admin key. It uses the
`https://api.deepl.com` server by default, and accepts the same connection
options as `DeepLClient`, see [Configuration](#configuration).

```javascript
import * as deepl from 'deepl-node';

const adminClient = new deepl.DeepLAdminClient('YOUR_ADMIN_KEY');
```

#### Managing developer keys

```javascript
let key = await adminClient.createDeveloperKey({ label: 'Staging Team Key' });
console.log(`Created ${key.label} (${key.keyId})`);

for (const k of await adminClient.listDeveloperKeys()) {
    console.log(`${k.label}: deactivated=${k.isDeactivated}`);
}

key = await adminClient.renameDeveloperKey(key, 'Production Team Key');

// Limits 500000 characters and removes the speech-to-text limit. Other limits
// keep their current value.
key = await adminClient.setDeveloperKeyUsageLimits(key, {
    characters: 500000,
    speechToTextMilliseconds: null,
});

// Deactivation is permanent.
await adminClient.deactivateDeveloperKey(key);
```

`renameDeveloperKey()`, `setDeveloperKeyUsageLimits()` and
`deactivateDeveloperKey()` accept either a key ID or a `DeveloperKey` object.
These three and `createDeveloperKey()` return the resulting `DeveloperKey`.
Its `label` and `usageLimits` are `undefined` when the API does not return
them.
`createDeveloperKey()` takes optional `CreateDeveloperKeyOptions`: `label`, the
label of the new key (the API uses "DeepL API Key" if it is omitted). All four
take a trailing options argument (`CreateDeveloperKeyOptions`,
`DeactivateDeveloperKeyOptions`, `RenameDeveloperKeyOptions`,
`SetDeveloperKeyUsageLimitsOptions`) that accepts `extraBodyParameters`, which
are added last to the JSON request body.

`setDeveloperKeyUsageLimits()` changes only the limits you pass:
`characters`, `speechToTextMilliseconds` and `speechToSpeechMilliseconds`.
Omitted limits keep their current value, `null` removes a limit and `0` blocks
that usage.

#### Retrieving usage analytics

`getUsageAnalytics()` returns an `AdminUsageReport` for a date range. Dates are
UTC calendar days, and both the start day and the end day are included. The API
requires the end date to be after the start date, so a report covers at least
two days, and at most 366 days after it; otherwise it responds with an error.
Dates can be `'YYYY-MM-DD'` strings or `Date` objects. For a `Date`, the library
sends the UTC date of that moment: local midnight in UTC+2
(`2026-10-20T00:00+02:00`) is sent as `2026-10-19`. Use a string to send an
exact date. Invalid dates throw an `ArgumentError` before any request is sent.
Use the optional third parameter
`groupBy` to break the usage down by key (`'key'`, see `keyUsages`) or by key
and day (`'key_and_day'`, see `keyAndDayUsages`); other strings are sent
unchanged. The `groupBy` of the returned report
is the raw string the API reports, for example `'keyAndDay'`. The `startDate` and
`endDate` of all report types are `Date`s at UTC midnight. Usage breakdowns
contain the characters per product plus `speechToTextMinutes` and
`speechToSpeechMinutes`. Fields the API leaves out of a report are `undefined`,
never `0` or an empty breakdown: `totalUsage`, `startDate` and `endDate` of a
report, and `speechToSpeechMinutes` of an `AdminUsageBreakdown` or a
`CustomTagUsageBreakdown`.

```javascript
const report = await adminClient.getUsageAnalytics('2026-06-01', '2026-07-01', 'key');
console.log(`Total characters: ${report.totalUsage?.totalCharacters}`);
for (const keyUsage of report.keyUsages) {
    console.log(`${keyUsage.apiKeyLabel}: ${keyUsage.usage.totalCharacters}`);
}
```

`getCustomTagUsageAnalytics()` returns a `CustomTagUsageReport` with the usage
per custom tag. Use the optional third parameter `aggregateBy` to choose
between the whole period (`'period'`, the default) and per-day usage (`'day'`);
other strings are sent unchanged. The results are paginated: pass the
`nextPage` value of a report as the optional fourth parameter `page` to get the
next page.

```javascript
let page;
do {
    const report = await adminClient.getCustomTagUsageAnalytics(
        '2026-06-01',
        '2026-07-01',
        undefined,
        page,
    );
    for (const tagUsage of report.usage) {
        console.log(`${tagUsage.customTag}: ${tagUsage.breakdown.totalCharacters}`);
    }
    page = report.nextPage;
} while (page !== undefined);
```

`getLanguagePairUsageAnalytics()` returns a `LanguagePairUsageReport` with the
usage per source and target language pair. The API accepts a start date no
later than today (UTC) and at most 63 days in the past, and reports data up to
the previous UTC day. Use the optional third parameter `groupBy` with `'key'`
to split the usage by API key (`apiKey` and `apiKeyLabel` of each entry; keys
no longer on the account appear as `'-'` and `'unknown'`), and the optional
fourth parameter `aggregateBy` to choose between the whole period (`'period'`,
the default) and per-day usage (`'day'`, see `usageDate`); other strings are
sent unchanged. The `groupBy` of the returned report lists the grouping
dimensions and is empty without grouping. Results are paginated like the
custom tag report: pass `nextPage` as the optional fifth parameter `page`.
Accounts without language pair-level data get an empty `languagePairUsages`.

```javascript
const report = await adminClient.getLanguagePairUsageAnalytics(
    '2026-10-01',
    '2026-10-14',
    'key',
    'day',
);
for (const pair of report.languagePairUsages) {
    console.log(
        `${pair.sourceLanguage}->${pair.targetLanguage} ${pair.apiKeyLabel}: ` +
            `${pair.usage.totalCharacters}`,
    );
}
```

### Writing a Plugin

If you use this library in an application, please identify the application with
the `appInfo` field in the `DeepLClientOptions`, which takes the name and version of the app:

```javascript
const options = {appInfo: { appName: 'sampleNodeTranslationApp', appVersion: '1.2.3' },};
const deeplClient = new deepl.DeepLClient('YOUR_AUTH_KEY', options);
```

This information is passed along when the library makes calls to the DeepL API.
Both name and version are required.

### Configuration

The `DeepLClient` constructor accepts configuration options as a second argument,
for example:

```javascript
const options = { maxRetries: 5, minTimeout: 10000 };
const deeplClient = new deepl.DeepLClient('YOUR_AUTH_KEY', options);
```

The available options are:

-   `maxRetries`: the maximum `Number` of retries after the first attempt, per
    function call. By default, 5 retries are made (6 attempts in total); 0
    disables retries. A negative or non-integer value throws an `ArgumentError`.
    See [Request retries](#request-retries).
-   `minTimeout`: the `Number` of milliseconds each HTTP request attempt may
    take, connecting (through a proxy included), sending the request and
    waiting for the response headers; while the response body is read, it
    bounds each pause between data. The default value is 10000 (10 seconds).
-   `serverUrl`: `string` containing the URL of the DeepL API, can be overridden
    for example for testing purposes. By default, the URL is selected based on the
    user account type (free or paid): `deepl.isFreeAccountAuthKey(authKey)`
    returns true for a Free account key (it ends in `:fx`). The value must be an
    absolute `http` or `https` URL (a path prefix is kept); any other value
    throws an `ArgumentError`.
-   `headers`: extra HTTP headers attached to every HTTP request. By default, no
    extra headers are used. Note that Authorization and User-Agent headers are
    added automatically. A header in this option replaces the library's header
    of the same name in any casing, including Authorization and User-Agent.
    `Content-Type`, `Content-Length`, `Transfer-Encoding` and `Host` headers in
    this option are ignored.
-   `proxy`: define the hostname, and port of the proxy server, and optionally
    the protocol, and authorization (as an auth object with username and
    password fields). Alternatively, a proxy URL string such as
    `'http://user:pass@proxy.example.com:3128'` (`http` or `https` with a host;
    any other string throws an `ArgumentError`), see
    [Proxy configuration](#proxy-configuration).

### Rephrasing Text

To rephrase text, call `rephraseText()`. The first argument is a string containing the text you want to rephrase, or an array of strings if you want to rephrase multiple texts.

The second argument is the target language code. Language codes are **case-insensitive** strings, for example, `'de'`, `'fr'`, `'en'`. The target language code can also be `null` to enable auto-detection of the target language. An empty string throws an `ArgumentError`.

The third argument is optional and is a `RephraseTextOptions` object (it extends `BaseRequestOptions`) with the following properties:
-   `writingStyle`: the writing style of the rephrased text. Possible values are defined in the `WritingStyle` enum.
-   `tone`: the tone of the rephrased text. Possible values are defined in the `WritingTone` enum. The API accepts either `writingStyle` or `tone` in a request, not both.
-   `extraBodyParameters`: extra parameters to add to the request body. They can override parameters set by the library.

`rephraseText()` returns a Promise that fulfills with a `WriteResult` object or an array of `WriteResult` objects corresponding to your input text(s). The `WriteResult` object has the following properties:
- `text`: the rephrased text,
- `detectedSourceLang`: the detected source language code,
- `targetLang`: the target language code.

```javascript
// Rephrasing a text in academic style:
const rephrasedResult = await deeplClient.rephraseText('This is an example text.', 'en', {
    writingStyle: deepl.WritingStyle.ACADEMIC,
});
console.log(rephrasedResult.text); // The rephrased text in academic style

// Rephrasing multiple texts in a friendly tone:
const rephrasedTexts = await deeplClient.rephraseText(
    ['How are you?', 'What are you doing today?'],
    'de',
    { tone: deepl.WritingTone.FRIENDLY },
);
console.log(rephrasedTexts[0].text); // The rephrased text for "How are you?" in a friendly tone
console.log(rephrasedTexts[1].text); // The rephrased text for "What are you doing today?" in a friendly tone
```

### Correcting Text

To correct grammar, spelling and punctuation, call `correctText()`. The first argument is a string containing the text you want to correct, or an array of strings if you want to correct multiple texts.

The second argument is optional and is the target language code, for example `'de'` or `'en-US'`. If it is omitted or `null`, the language of the input text is used. An empty string throws an `ArgumentError`.

The third argument is optional and is a `CorrectTextOptions` object (it is `BaseRequestOptions`) with the following property:
-   `extraBodyParameters`: extra parameters to add to the request body. They can override parameters set by the library.

`correctText()` returns a Promise that fulfills with a `WriteResult` object or an array of `WriteResult` objects corresponding to your input text(s). The `WriteResult` object has the following properties:
- `text`: the corrected text,
- `detectedSourceLang`: the detected source language code,
- `targetLang`: the target language code.

```javascript
// Correcting a single text:
const corrected = await deeplClient.correctText('I has a apple.', 'en-US');
console.log(corrected.text); // It has an apple.

// Correcting multiple texts:
const correctedTexts = await deeplClient.correctText(['I has a apple.', 'She go to school.']);
console.log(correctedTexts[1].text); // She goes to school.
```


#### Logging

`deepl-node` logs debug and info messages for every HTTP request and response
using the `loglevel` module, to the `'deepl'` logger. You can reconfigure the
log level as follows:

```javascript
import log from 'loglevel';

log.getLogger('deepl').setLevel('debug'); // Or 'info'
```

The `loglevel` package also supports plugins, see
[the documentation](https://www.npmjs.com/package/loglevel#plugins).

#### Proxy configuration

You can configure a proxy by specifying the `proxy` argument when constructing a
`deepl.DeepLClient`:

```javascript
const options = {proxy: {host: 'localhost', port: 3000}};
const deeplClient = new deepl.DeepLClient('YOUR_AUTH_KEY', options);
```

The proxy may also be given as a URL; the protocol, host, port and optional
credentials are taken from it. Only `http` and `https` proxy URLs are accepted;
a SOCKS proxy is not supported:

```javascript
const options = {proxy: 'http://user:pass@localhost:3000'};
const deeplClient = new deepl.DeepLClient('YOUR_AUTH_KEY', options);
```

The proxy argument is passed to the underlying `axios` request, see the
[documentation for axios][axios-proxy-docs]. A proxy that does not answer within
the timeout of an attempt (`minTimeout`) fails it with a `ConnectionError`,
which is retried like other timeouts. A proxy that refuses the CONNECT request
with any status other than 2xx, for example 407 when its credentials are missing
or wrong, fails the request with a `ConnectionError` whose `shouldRetry` is
false; it is not retried.

#### Anonymous platform information

By default, we send some basic information about the platform the client library
is running on with each request, see [here for an explanation](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/User-Agent).
This data is completely anonymous and only used to improve our product, not track
any individual users. If you do not wish to send this data, you can opt-out when
creating your `DeepLClient` object by setting the `sendPlatformInfo` flag in
the `DeepLClientOptions` to `false` like so:

```javascript
const options = {sendPlatformInfo: false};
const deeplClient = new deepl.DeepLClient('YOUR_AUTH_KEY', options);
```

### Request retries

Requests to the DeepL API that fail due to transient conditions will be
retried: HTTP 429 and 5xx responses, and network failures such as timeouts,
refused or reset connections, response bodies cut off mid-read, unreachable
hosts or networks and DNS lookup failures. The maximum number of
retries can be configured when constructing the `DeepLClient` object using the
`maxRetries` option. The timeout for each request attempt may be controlled
using the `minTimeout` option. An exponential-backoff strategy is used, so
requests that fail multiple times will incur delays: with the default
`maxRetries` an unreachable server fails after about 16 seconds. Set
`maxRetries: 0` to fail at once.

Methods that create a resource are retried only when the request was not
sent: after rate limiting (HTTP 429), DNS failures, refused connections,
unreachable hosts or networks and timeouts or resets before the connection was
established (for HTTPS, before the TLS handshake completed, through a proxy
too), as repeating them after other failures could create a duplicate.
They are `translateDocument()` and `translateDocumentUpload()`, the glossary,
spoken terms, style rule, custom instruction and style profile creates,
`createTranslationMemoryImport()`, `createTranslationMemoryExport()` and the
translation memory file helpers that call them, and
`DeepLAdminClient.createDeveloperKey()`.

### Cancelling requests

Every method of `DeepLClient` and `DeepLAdminClient` that sends a request
accepts an `AbortSignal` as the `signal` option. Methods without other options
take it as a trailing `options` argument, for example
`getUsage({ signal })`. Aborting cancels the request in flight, any retry not
sent yet and, for `translateDocument()`, `translateDocumentWaitUntilDone()`,
`waitUntilTranslationMemoryJobDone()` and the translation memory file helpers,
the wait between status checks. The returned promise rejects with the signal's
abort reason as is, not wrapped in a `DeepLError`: an `AbortError`
`DOMException` unless `abort()` was given a reason. Aborting does not undo what
the API already processed; a document translation that was uploaded keeps
running.

```javascript
const controller = new AbortController();
setTimeout(() => controller.abort(), 2000);
try {
    await deeplClient.translateText('Hello, world!', null, 'de', {
        signal: controller.signal,
    });
} catch (error) {
    if (controller.signal.aborted) {
        console.log('Translation cancelled');
    } else {
        throw error;
    }
}

// The same for a timeout:
await deeplClient.getUsage({ signal: AbortSignal.timeout(5000) });
```

### Errors

All errors thrown by the library extend `DeepLError`, except the abort reason
of a cancelled request (see [Cancelling requests](#cancelling-requests)). It has an
`httpStatusCode` property with the HTTP status of the failed response
(`undefined` if there was no response) and a `shouldRetry` property that is
true for failures a later retry could resolve (HTTP 429, 5xx and transient
network failures), after the library has already retried them `maxRetries`
times. For methods that create a resource (see [Request retries](#request-retries)),
`shouldRetry` is true only when the request was not processed (HTTP 429, DNS
failures, refused connections, unreachable hosts or networks, and timeouts or
resets while connecting, TLS handshake included, also through a proxy), as
resending it after other failures could create a duplicate. A response body that is cut off mid-read is
retried, except for creates; its `ConnectionError` has `shouldRetry` true
either way. The subclasses are:

-   `AuthorizationError`: HTTP 401 or 403, the authentication key is invalid.
-   `NotFoundError`: HTTP 404, the requested resource does not exist, including
    glossaries, and a glossary dictionary missing from
    `getMultilingualGlossaryDictionaryEntries()`.
-   `TooManyRequestsError`: HTTP 429, after all retries.
-   `QuotaExceededError`: HTTP 456, the quota of the billing period is used up.
-   `DocumentNotReadyError`: HTTP 503 while downloading a translated document
    (`translateDocumentDownload()`).
-   `ConnectionError`: the request got no complete HTTP response from the API,
    for example a timeout, a response body cut off mid-read, or a proxy that
    refused the CONNECT request.
-   `DocumentTranslationError`: a document translation failed. The cause is in
    its `error` property, and `httpStatusCode` and `shouldRetry` are copied
    from it when it is a `DeepLError`.
-   `TranslationMemoryJobError`: `importTranslationMemoryFromFilepath()` or
    `exportTranslationMemoryToFilepath()` failed. The cause is in its `error`
    property, the job ID in `jobId` once the job was created, the last fetched
    job status in `job`, and `httpStatusCode` and `shouldRetry` are copied from the cause when it is a `DeepLError`.
-   `ArgumentError`: an argument failed client-side validation, for example an
    empty auth key, text, language code, glossary name or ID, a `null`
    `glossaryIds` element, or an invalid option combination. No request is
    sent. A `null` resource option such as `glossary` or `translationMemory`
    is unset, like `undefined`.

Other failed responses, and responses that cannot be parsed, throw a
`DeepLError`.

## Issues

If you experience problems using the library, or would like to request a new
feature, please open an [issue][issues].

## Development

We welcome Pull Requests, please read the
[contributing guidelines](CONTRIBUTING.md).

### Environment Variables

There are multiple ways to manage your own environment variables. You can choose what works best for you. Make sure that only the values for one stage (local, prod, etc) are active at one time.

**Using a global .rc file (such as ~/.bashrc):**

```sh
export DEEPL_AUTH_KEY={YOUR_API_KEY}
export DEEPL_SERVER_URL=https://api.deepl.com
```

**Using .env file**:

(Benefits include: No need to refresh terminal when changing stages, can be used to isolate vars between multiple projects)

- Copy `.env.example` file to a `.env` file 
    - The `.env` file will never be stored in git, so your local credentials will not be shared
- Edit `.env` file to your own desired variables

### Tests

The tests are split into two groups, selected by `npm` script:

- `npm run test:offline` runs `tests/offline`. These tests intercept all HTTP
  traffic with [nock][nock], so they need no network and no authentication key.
  They check the requests that the library sends for every option, and how it
  handles errors, retries and polling.
- `npm run test:real-api` runs `tests/realApi`. These tests send one request per
  API endpoint to the DeepL API, using the authentication key and server URL
  defined by the `DEEPL_AUTH_KEY` and `DEEPL_SERVER_URL` environment variables.
  They create and delete glossaries, style rules, translation memories and
  spoken terms collections named
  `sdktest-node-...`.

`npm test` runs both groups. Be aware that the real-API tests make DeepL API
requests that contribute toward your API usage.

[api-docs]: https://www.deepl.com/docs-api?utm_source=github&utm_medium=github-nodejs-readme
[api-docs-context-param]: https://www.deepl.com/docs-api/translating-text/?utm_source=github&utm_medium=github-nodejs-readme
[api-docs-csv-format]: https://www.deepl.com/docs-api/managing-glossaries/supported-glossary-formats/?utm_source=github&utm_medium=github-nodejs-readme
[axios-proxy-docs]: https://axios-http.com/docs/req_config
[create-account]: https://www.deepl.com/pro?utm_source=github&utm_medium=github-nodejs-readme#developer
[issues]: https://github.com/DeepL/deepl-node/issues
[nock]: https://github.com/nock/nock
[node-version-list]: https://nodejs.dev/en/about/releases/
[pro-account]: https://www.deepl.com/pro-account/?utm_source=github&utm_medium=github-nodejs-readme
