// Copyright 2022 DeepL SE (https://www.deepl.com)
// Use of this source code is governed by an MIT
// license that can be found in the LICENSE file.

import { GlossaryEntries } from './glossaryEntries';

/**
 * Optional proxy configuration, may be specified as proxy in HttpClientOptions.
 * @see HttpClientOptions.proxy
 */
export interface ProxyConfig {
    host: string;
    port: number;
    auth?: {
        username: string;
        password: string;
    };
    protocol?: string;
}

/**
 * Optional identifier for the app that is using this library, may be specified
 * as appInfo in HttpClientOptions.
 * @see HttpClientOptions.appInfo
 */
export interface AppInfo {
    appName: string;
    appVersion: string;
}

/**
 * Connection options shared by all clients.
 */
export interface HttpClientOptions {
    /**
     * HTTP headers attached to every HTTP request. By default, no extra headers are used. Note that
     * during client initialization headers for Authorization and User-Agent are added. A header in
     * this option replaces the library's header of the same name (in any casing), including
     * Authorization and User-Agent. Content-Type, Content-Length, Transfer-Encoding and Host
     * headers in this option are ignored.
     */
    headers?: Record<string, string>;

    /**
     * The maximum number of retries after the first attempt, per request. By default, 5 retries
     * are made (6 attempts in total); 0 disables retries. A negative or non-integer value throws
     * an ArgumentError. Note: only errors due to transient conditions are retried: HTTP 429, 5xx
     * and network failures (connect, DNS, timeout, unreachable host or network).
     */
    maxRetries?: number;

    /**
     * Timeout for each HTTP request attempt, in milliseconds: connecting (through a proxy
     * included), sending the request and waiting for the response headers; while the response
     * body is read, it bounds each pause between data. The default timeout if this value is
     * unspecified is 10 seconds (10000).
     */
    minTimeout?: number;

    /**
     * Define the host, port and protocol of the proxy server, either as a ProxyConfig or as a
     * proxy URL such as 'http://user:pass@proxy.example.com:3128'. A proxy URL must use http or
     * https and have a host; any other string throws an ArgumentError.
     */
    proxy?: ProxyConfig | string;

    /**
     * Define if the library is allowed to send more detailed information about which platform
     * it is running on with each API call. Defaults to true if undefined.
     */
    sendPlatformInfo?: boolean;

    /**
     * Identifies the application using this client library, will be sent in the `User-Agent` header
     */
    appInfo?: AppInfo;
}

/**
 * Options that can be specified when constructing a DeepLClient.
 */
export interface DeepLClientOptions extends HttpClientOptions {
    /**
     * Base URL of DeepL API, can be overridden for example for testing purposes. Must be an
     * absolute http/https URL; a path prefix is kept. By default, the correct DeepL API URL is
     * selected based on the user account type (free or paid).
     */
    serverUrl?: string;
}

// `string & Record<never, never>` accepts any string, e.g. values the API adds later, while
// keeping editor completion for the listed members.
export type Formality =
    | 'less'
    | 'more'
    | 'default'
    | 'prefer_less'
    | 'prefer_more'
    | (string & Record<never, never>);
/**
 * Sentence splitting mode: '1' (split on punctuation and newlines), '0' (no splitting) or
 * 'nonewlines' (split on punctuation only). 'off' is sent as '0'.
 */
export type SentenceSplittingMode =
    | '1'
    | '0'
    | 'off'
    | 'nonewlines'
    | (string & Record<never, never>);
export type TagHandlingMode = 'html' | 'xml' | (string & Record<never, never>);
export type TagHandlingVersion = 'v1' | 'v2' | (string & Record<never, never>);
export type ModelType =
    | 'quality_optimized'
    | 'latency_optimized'
    | 'prefer_quality_optimized'
    | (string & Record<never, never>);
export type GlossaryId = string;
export type StyleId = string;
export type TranslationMemoryId = string;
export type ExampleDocumentId = string;
export type TagList = string | string[];

/**
 * Extra request parameters to be passed with requests. In a JSON body each value is sent with
 * its JSON type, `null` as JSON `null`; in a form body a `null` value removes the parameter of
 * that name. An `undefined` value is ignored.
 */
export type RequestParameters = Record<string, unknown>;

/**
 * Options accepted by every request method.
 */
export interface RequestOptions {
    /**
     * Cancels the call when aborted: the HTTP request in flight, any retry not yet sent and, for
     * polling methods, the wait between status checks. The returned promise then rejects with the
     * signal's abort reason (an `AbortError` DOMException unless `abort()` was given a reason),
     * never wrapped in a DeepLError. Aborting does not undo what the API already processed.
     */
    signal?: AbortSignal;
}

/**
 * Options for requests that send a body, extended by the options of each operation.
 */
export interface BaseRequestOptions extends RequestOptions {
    /**
     * Extra parameters to be added to the request body.
     * Keys in this object will be added to the request body, and can override built-in parameters.
     * Values keep their JSON type in JSON bodies; `null` is sent as JSON `null` in JSON bodies
     * and removes the parameter of that name in the document upload's form body.
     * This is mostly used by DeepL employees to test functionality, or for beta programs.
     */
    extraBodyParameters?: RequestParameters;
}

/**
 * Information about a glossary, excluding the entry list. {@link GlossaryInfo} is compatible with the
 * /v2 glossary endpoints and can only support mono-lingual glossaries (e.g. a glossary with only one source and
 * target language defined).
 */
export interface GlossaryInfo {
    /** Unique ID assigned to the glossary. */
    readonly glossaryId: GlossaryId;
    /** User-defined name assigned to the glossary. */
    readonly name: string;
    /** Indicates whether the glossary may be used for translations. */
    readonly ready: boolean;
    /** Language code of the glossary source terms. */
    readonly sourceLang: SourceGlossaryLanguageCode;
    /** Language code of the glossary target terms. */
    readonly targetLang: TargetGlossaryLanguageCode;
    /** Time when the glossary was created. */
    readonly creationTime: Date;
    /** The number of entries contained in the glossary. */
    readonly entryCount: number;
}

/**
 * Options that can be specified when translating text.
 */
export interface TranslateTextOptions extends BaseRequestOptions {
    /**
     * Specifies how input translation text should be split into sentences.
     * - '1': Input translation text will be split into sentences using both newlines and
     *   punctuation, this is the default behaviour.
     * - '0' or 'off': Input translation text will not be split into sentences. This is advisable
     *   for applications where each input translation text is only one sentence.
     * - 'nonewlines': Input translation text will be split into sentences using only punctuation
     *   but not newlines.
     */
    splitSentences?: SentenceSplittingMode;

    /** Set to true to prevent the translation engine from correcting some formatting aspects, and
     * instead leave the formatting unchanged, default is false. */
    preserveFormatting?: boolean;

    /** Controls whether translations should lean toward formal or informal language. */
    formality?: Formality;

    /** Specifies the ID of a glossary to use with translation. Or
     * using the given v2 glossary or given multilingual glossary.
     *
     * Cannot be combined with `glossaryIds`.
     * @deprecated Use {@link TranslationCustomizations.glossaryIds} via `customizations` instead. Will be
     * removed in the next major version.
     */
    glossary?: GlossaryId | GlossaryInfo | MultilingualGlossaryInfo;

    /** Specifies the IDs of up to 5 glossaries to use with translation. Glossaries
     * are applied in the order given, with the first matching term taking
     * precedence. Accepts glossary ID strings, GlossaryInfo, or
     * MultilingualGlossaryInfo objects (the `.glossaryId` is extracted).
     *
     * Without `sourceLang`, DeepL detects the source language and uses the
     * glossary's dictionary for the detected language pair. Cannot be combined
     * with the singular `glossary` option.
     * @deprecated Use {@link TranslationCustomizations.glossaryIds} via `customizations` instead. Will be
     * removed in the next major version.
     */
    glossaryIds?: Array<GlossaryId | GlossaryInfo | MultilingualGlossaryInfo>;

    /** Specifies the ID of a style rule to use with translation, or
     * a StyleRuleInfo object as returned by getAllStyleRules().
     * @deprecated Use {@link TranslationCustomizations.styleRule} via `customizations` instead. Will be
     * removed in the next major version.
     */
    styleRule?: StyleId | StyleRuleInfo;

    /** Specifies the ID of a style profile to use with translation, or a StyleProfile object
     * as returned by getStyleProfile(). The style profile applies its linked glossaries, style
     * rule lists and translation memories; a component that does not fit the language pair is
     * left out. Cannot be combined with the glossary, style rule, translation memory or custom
     * instructions options; the API rejects such requests. Cannot be combined with
     * `customizations`.
     */
    styleProfile?: string | StyleProfile;

    /** Specifies the ID of a translation memory to use with translation, or
     * a TranslationMemoryInfo object as returned by listTranslationMemories().
     * @deprecated Use {@link TranslationCustomizations.translationMemories} via `customizations` instead. Will be
     * removed in the next major version.
     */
    translationMemory?: TranslationMemoryId | TranslationMemoryInfo;

    /**
     * Specifies the minimum similarity threshold (0 to 100) for translation memory matches.
     * @deprecated Use {@link TranslationCustomizations.translationMemories} via `customizations` instead. Will be
     * removed in the next major version.
     */
    translationMemoryThreshold?: number;

    /**
     * Set to true to return the translation memory segments used in each translation, in
     * {@link TextResultCustomizations.translationMemoryMatches}. Sent only when set. Requires a
     * translation memory on the request (`customizations.translationMemories`, `translationMemory`
     * or one linked through `styleProfile`); the API rejects the request otherwise. Can be
     * combined with `customizations` and `styleProfile`.
     */
    showTranslationMemoryMatches?: boolean;

    /** Type of tags to parse before translation, options are 'html' and 'xml'. */
    tagHandling?: TagHandlingMode;

    /** Version of tag handling to use, options are 'v1' and 'v2'. */
    tagHandlingVersion?: TagHandlingVersion;

    /** Set to false to disable automatic tag detection, default is true. */
    outlineDetection?: boolean;

    /** Specifies additional context to influence translations, that is not
     * translated itself. Characters in the `context` parameter are not counted
     * toward billing.
     * See the API documentation for more information and example usage. */
    context?: string;

    /** Type of translation model to use. */
    modelType?: ModelType;

    /** List of XML tags that should be used to split text into sentences. */
    splittingTags?: TagList;

    /** List of XML tags that should not be used to split text into sentences. */
    nonSplittingTags?: TagList;

    /** List of XML tags containing content that should not be translated. */
    ignoreTags?: TagList;

    /**
     * List of custom instructions to guide the translation. Maximum 10 instructions,
     * each with a maximum length of 300 characters.
     * @deprecated Use {@link TranslationCustomizations.customInstructions} via `customizations` instead. Will be
     * removed in the next major version.
     */
    customInstructions?: string[];

    /**
     * Customizations to apply to the translation: glossaries, a style rule, custom instructions,
     * translation memories and example documents. Only the fields that are set are sent; an empty
     * object is sent as `{}`. Cannot be combined with `glossary`, `glossaryIds`, `styleRule`,
     * `styleProfile`, `translationMemory`, `translationMemoryThreshold` or `customInstructions`:
     * translateText() then throws a CustomizationsConflictError before sending a request.
     */
    customizations?: TranslationCustomizations;
}

/**
 * What happens to a text when a glossary in `customizations.glossaryIds` has no dictionary for its
 * language pair: 'fail' (the API default) rejects the request, 'skip' translates the text without
 * that glossary.
 */
export type OnNoMatch = 'fail' | 'skip' | (string & Record<never, never>);

/** A translation memory to use in {@link TranslationCustomizations.translationMemories}. */
export interface TranslationMemoryCustomization {
    /** ID of the translation memory, or a TranslationMemoryInfo object. */
    translationMemory: TranslationMemoryId | TranslationMemoryInfo;
    /**
     * Minimum similarity threshold (50 to 100, the API default is 75) for matches. One threshold
     * applies to all translation memories: set it on the first entry or give every entry the
     * same value.
     */
    threshold?: number;
}

/**
 * The `customizations` of {@link TranslateTextOptions}. Field limits and values are checked by the
 * API, not by this library.
 */
export interface TranslationCustomizations {
    /**
     * Up to 5 glossaries, as IDs, GlossaryInfo or MultilingualGlossaryInfo objects. Glossaries are
     * applied in the order given, with the first matching term taking precedence.
     */
    glossaryIds?: Array<GlossaryId | GlossaryInfo | MultilingualGlossaryInfo>;
    /** ID of a style rule, or a StyleRuleInfo object as returned by getAllStyleRules(). */
    styleRule?: StyleId | StyleRuleInfo;
    /** Up to 10 custom instructions, each with a maximum length of 300 characters. */
    customInstructions?: string[];
    /** Up to 5 translation memories; the API applies the best match across all of them. */
    translationMemories?: TranslationMemoryCustomization[];
    /**
     * Example documents to guide the translation, as IDs or ExampleDocumentInfo objects as returned
     * by listExampleDocuments().
     */
    exampleDocumentIds?: (ExampleDocumentId | ExampleDocumentInfo)[];
    /** What happens when a glossary has no dictionary for the language pair; glossaries only. */
    onNoMatch?: OnNoMatch;
}

/**
 * Options that can be specified when translating documents.
 */
export interface DocumentTranslateOptions extends BaseRequestOptions {
    /** Controls whether translations should lean toward formal or informal language. */
    formality?: Formality;

    /** Specifies the ID of a glossary to use with translation. Or
     * using the given v2 glossary or given multilingual glossary.
     *
     * Cannot be combined with `glossaryIds`.
     */
    glossary?: GlossaryId | GlossaryInfo | MultilingualGlossaryInfo;

    /** Specifies the IDs of up to 5 glossaries to use with translation. Glossaries
     * are applied in the order given, with the first matching term taking
     * precedence. Accepts glossary ID strings, GlossaryInfo, or
     * MultilingualGlossaryInfo objects (the `.glossaryId` is extracted).
     *
     * Requires `sourceLang` to be set. Cannot be combined with the singular
     * `glossary` option.
     */
    glossaryIds?: Array<GlossaryId | GlossaryInfo | MultilingualGlossaryInfo>;

    /** Specifies the ID of a style rule to use with translation, or
     * a StyleRuleInfo object as returned by getAllStyleRules().
     */
    styleRule?: StyleId | StyleRuleInfo;

    /** Specifies the ID of a style profile to use with translation, or a StyleProfile object
     * as returned by getStyleProfile(). The style profile applies its linked glossaries, style
     * rule lists and translation memories; a component that does not fit the language pair is
     * left out. Cannot be combined with the glossary, style rule, translation memory or custom
     * instructions options; the API rejects such requests. A style profile that does not exist
     * fails the document translation with a DocumentTranslationError.
     */
    styleProfile?: string | StyleProfile;

    /** Specifies the ID of a translation memory to use with translation, or
     * a TranslationMemoryInfo object as returned by listTranslationMemories().
     */
    translationMemory?: TranslationMemoryId | TranslationMemoryInfo;

    /**
     * Specifies up to 5 translation memories to use with translation, as IDs or
     * TranslationMemoryInfo objects as returned by listTranslationMemories(). Each segment is
     * compared against all of them and the best match is applied; the order sets no priority.
     * The API leaves out translation memories that it cannot use, without an error. Sent as one
     * comma-separated field; an empty list is not sent. Cannot be combined with
     * `translationMemory` or `styleProfile`; the API rejects such requests.
     */
    translationMemoryIds?: (TranslationMemoryId | TranslationMemoryInfo)[];

    /**
     * Specifies the minimum similarity threshold (0 to 100) for translation memory matches.
     * Requires `translationMemory` or a non-empty `translationMemoryIds`, and applies to every
     * listed translation memory.
     */
    translationMemoryThreshold?: number;

    /**
     * Specifies up to 10 instructions, each with up to 300 characters, to customize the
     * translation behavior, for example `['Use a friendly, diplomatic tone']`. Sent as one field
     * holding a JSON array of strings; an empty list is not sent. Cannot be combined with
     * `styleProfile`; the API rejects such requests.
     */
    customInstructions?: string[];

    /**
     * File name including extension, sent with the upload; the API uses its extension to
     * detect the document type. Required unless the input is a file path, where it defaults
     * to the path's base name.
     */
    filename?: string;

    /**
     * File extension of the desired format of the translated document, for example `'docx'`.
     * If unspecified, the translated document has the same format as the input document.
     */
    outputFormat?: string;

    /**
     * Set to `true` to add a "Translated by DeepL" watermark to the translated document. Only
     * supported for `docx` and `pdf` output; the API ignores it for other output formats.
     */
    enableWatermark?: boolean;

    /**
     * Used by `translateDocument()` only: maximum time in milliseconds to wait for the document
     * translation between upload and download. When it expires, `translateDocument()` rejects
     * with a DocumentTranslationError. If unset, it waits without limit.
     */
    timeoutMs?: number;
}

/**
 * Language codes that may be used as a source or target language.
 * Note: although the language code type definitions are case-sensitive, this package and the DeepL
 * API accept case-insensitive language codes.
 */
type CommonLanguageCode =
    | 'ace'
    | 'af'
    | 'an'
    | 'ar'
    | 'as'
    | 'ay'
    | 'az'
    | 'ba'
    | 'be'
    | 'bg'
    | 'bho'
    | 'bn'
    | 'br'
    | 'bs'
    | 'ca'
    | 'ceb'
    | 'ckb'
    | 'cs'
    | 'cy'
    | 'da'
    | 'de'
    | 'el'
    | 'eo'
    | 'es'
    | 'et'
    | 'eu'
    | 'fa'
    | 'fi'
    | 'fr'
    | 'ga'
    | 'gl'
    | 'gn'
    | 'gom'
    | 'gu'
    | 'ha'
    | 'he'
    | 'hi'
    | 'hr'
    | 'ht'
    | 'hu'
    | 'hy'
    | 'id'
    | 'ig'
    | 'is'
    | 'it'
    | 'ja'
    | 'jv'
    | 'ka'
    | 'kk'
    | 'kmr'
    | 'ko'
    | 'ky'
    | 'la'
    | 'lb'
    | 'lmo'
    | 'ln'
    | 'lt'
    | 'lv'
    | 'mai'
    | 'mg'
    | 'mi'
    | 'mk'
    | 'ml'
    | 'mn'
    | 'mr'
    | 'ms'
    | 'mt'
    | 'my'
    | 'nb'
    | 'ne'
    | 'nl'
    | 'oc'
    | 'om'
    | 'pa'
    | 'pag'
    | 'pam'
    | 'pl'
    | 'prs'
    | 'ps'
    | 'qu'
    | 'ro'
    | 'ru'
    | 'sa'
    | 'scn'
    | 'sk'
    | 'sl'
    | 'sq'
    | 'sr'
    | 'st'
    | 'su'
    | 'sv'
    | 'sw'
    | 'ta'
    | 'te'
    | 'tg'
    | 'th'
    | 'tk'
    | 'tl'
    | 'tn'
    | 'tr'
    | 'ts'
    | 'tt'
    | 'uk'
    | 'ur'
    | 'uz'
    | 'vi'
    | 'wo'
    | 'xh'
    | 'yi'
    | 'yue'
    | 'zh'
    | 'zu';

/**
 * Language codes that may be used as a source language.
 * Note: although the language code type definitions are case-sensitive, this package and the DeepL
 * API accept case-insensitive language codes.
 */
export type SourceLanguageCode = CommonLanguageCode | 'en' | 'pt';

/**
 * Language codes that may be used as a target language.
 * 'en' and 'pt' translate as American English (en-US) and European Portuguese (pt-PT); use a
 * regional variant to choose explicitly.
 * Note: although the language code type definitions are case-sensitive, this package and the DeepL
 * API accept case-insensitive language codes.
 */
export type TargetLanguageCode =
    | CommonLanguageCode
    | 'en'
    | 'pt'
    | 'de-CH'
    | 'de-DE'
    | 'en-GB'
    | 'en-US'
    | 'es-419'
    | 'es-ES'
    | 'fr-CA'
    | 'fr-FR'
    | 'pt-BR'
    | 'pt-PT'
    | 'zh-HANS'
    | 'zh-HANT';

/**
 * All language codes, including source-only and target-only language codes.
 * Note: although the language code type definitions are case-sensitive, this package and the DeepL
 * API accept case-insensitive language codes.
 */
export type LanguageCode = SourceLanguageCode | TargetLanguageCode;

/**
 * Accepted for source-language parameters: any {@link SourceLanguageCode}, or any other language
 * code string (e.g. one returned by getSourceLanguages() that this package does not list yet).
 */
export type SourceLanguageCodeInput = SourceLanguageCode | (string & Record<never, never>);

/**
 * Accepted for target-language parameters: any {@link TargetLanguageCode}, or any other language
 * code string (e.g. one returned by getTargetLanguages() that this package does not list yet).
 */
export type TargetLanguageCodeInput = TargetLanguageCode | (string & Record<never, never>);

/**
 * Accepted for language parameters that take source or target languages: any
 * {@link LanguageCode}, or any other language code string.
 */
export type LanguageCodeInput = LanguageCode | (string & Record<never, never>);

/**
 * Language codes that do not include a regional variant, for example 'en' is included, but 'en-US'
 * is not.
 */
export type NonRegionalLanguageCode = CommonLanguageCode | 'en' | 'pt';

/**
 * Language codes that may be used as a source language for glossaries.
 * Note: although the language code type definitions are case-sensitive, this package and the DeepL
 * API accept case-insensitive language codes.
 */
export type SourceGlossaryLanguageCode =
    | 'ar'
    | 'bg'
    | 'cs'
    | 'da'
    | 'de'
    | 'el'
    | 'en'
    | 'es'
    | 'et'
    | 'fi'
    | 'fr'
    | 'he'
    | 'hu'
    | 'id'
    | 'it'
    | 'ja'
    | 'ko'
    | 'lt'
    | 'lv'
    | 'nb'
    | 'nl'
    | 'pl'
    | 'pt'
    | 'ro'
    | 'ru'
    | 'sk'
    | 'sl'
    | 'sv'
    | 'tr'
    | 'uk'
    | 'vi'
    | 'zh';

/**
 * Language codes that may be used as a target language for glossaries.
 * Note: although the language code type definitions are case-sensitive, this package and the DeepL
 * API accept case-insensitive language codes.
 */
export type TargetGlossaryLanguageCode = SourceGlossaryLanguageCode;

/**
 * Information about the API usage: how much has been translated in this billing period, and the
 * maximum allowable amount.
 *
 * Depending on the account type, different usage types are included: the character field gives the
 * account's character usage. API Pro accounts also get per-key, speech and per-product usage and the
 * billing period. The anyCharacterLimitReached() function checks the character and apiKeyCharacter
 * usage.
 */
export interface Usage {
    /** Usage details for characters, for example due to the translateText() function. */
    readonly character?: UsageDetail;
    /**
     * Usage details for characters translated with this API key, as opposed to `character`, which
     * covers the whole account. Only present for API Pro accounts.
     */
    readonly apiKeyCharacter?: UsageDetail;
    /** Usage details for speech-to-text, in minutes. Only present for API Pro accounts. */
    readonly speechToTextMinutes?: UsageDetail;
    /** Usage details for speech-to-speech, in minutes. Only present for API Pro accounts. */
    readonly speechToSpeechMinutes?: UsageDetail;
    /** Per-product usage in the current billing period. Only present for API Pro accounts. */
    readonly products?: UsageProduct[];
    /** Start of the current billing period. Only present for API Pro accounts. */
    readonly startTime?: Date;
    /** End of the current billing period. Only present for API Pro accounts. */
    readonly endTime?: Date;

    /**
     * Returns true if the account's character limit or this API key's character limit is reached;
     * the speech minutes have their own details. An absent detail counts as not reached.
     */
    anyCharacterLimitReached(): boolean;

    /** Converts the usage details to a human-readable string. */
    toString(): string;
}

/**
 * Stores the count and limit for one usage type.
 */
export interface UsageDetail {
    /** The amount used of this usage type. */
    readonly count: number;
    /** The maximum allowable amount for this usage type. */
    readonly limit: number;

    /**
     * Returns true if the amount used has already reached or passed the allowable amount.
     */
    limitReached(): boolean;
}

/**
 * Usage of one product in the current billing period, part of the Usage object.
 */
export interface UsageProduct {
    /**
     * The product, for example 'translate', 'write', 'speechToText' or 'speechToSpeech';
     * undefined if the response does not contain it.
     */
    readonly productType?: string;
    /**
     * The unit the product is billed in, for example 'characters' or 'minutes'; undefined if the
     * response does not contain it.
     */
    readonly billingUnit?: string;
    /** Units used for this product by this API key; undefined if the response does not contain it. */
    readonly apiKeyUnitCount?: number;
    /**
     * Units used for this product by the whole account; undefined if the response does not
     * contain it.
     */
    readonly accountUnitCount?: number;
}

/**
 * Information about a language supported by DeepL translator.
 */
export interface Language {
    /** Name of the language in English. */
    readonly name: string;
    /**
     * Language code according to ISO 639-1, for example 'en'. Some target languages also include
     * the regional variant according to ISO 3166-1, for example 'en-US'.
     */
    readonly code: LanguageCode;
    /**
     * Only defined for target languages. If defined, specifies whether the formality option is
     * available for this target language.
     */
    readonly supportsFormality?: boolean;
}

/**
 * Information about a glossary dictionary, excluding the entry list. Is compatible with
 * the /v3 glossary endpoints and supports multi-lingual glossaries compared to the v2 version.
 * Glossaries now have multiple glossary dictionaries each with their own source language, target
 * language and entries.
 */
export interface MultilingualGlossaryDictionaryInfo {
    /** Language code of the glossary dictionary source terms. */
    readonly sourceLangCode: string;
    /** Language code of the glossary dictionary target terms. */
    readonly targetLangCode: string;
    /** The number of entries contained in the glossary dictionary. */
    readonly entryCount: number;
}

/**
 * Information about a multilingual glossary, excluding the entry list.
 */
export interface MultilingualGlossaryInfo {
    /** ID of the associated glossary. */
    readonly glossaryId: string;
    /** Name of the glossary chosen during creation. */
    readonly name: string;
    /** The dictionaries of the glossary. */
    readonly dictionaries: MultilingualGlossaryDictionaryInfo[];
    /** Time when the glossary was created. */
    readonly creationTime: Date;
}

/**
 * Information about one language's list in a spoken terms collection, excluding the terms.
 */
export interface SpokenTermsList {
    /** Language code of the list, for example 'en'. */
    readonly lang: string;
    /** Number of terms in the list. */
    readonly entryCount: number;
}

/**
 * Information about a spoken terms collection, excluding the terms.
 */
export interface SpokenTerms {
    /** ID of the spoken terms collection. */
    readonly spokenTermsId: string;
    /** Name of the spoken terms collection chosen during creation. */
    readonly name: string;
    /** Time when the spoken terms collection was created. */
    readonly creationTime: Date;
    /** The term lists of the collection, one per language. */
    readonly termLists: SpokenTermsList[];
}

/**
 * The terms of one language in a spoken terms collection.
 */
export interface SpokenTermsEntries {
    /** Language code of the terms, for example 'en'. */
    readonly lang: string;
    /** The terms, one string per term. */
    readonly entries: string[];
}

/**
 * Options for {@link DeepLClient.createSpokenTerms}.
 */
export type CreateSpokenTermsOptions = BaseRequestOptions;

/**
 * Options for {@link DeepLClient.updateSpokenTerms}. Only the fields that are set are sent.
 */
export interface UpdateSpokenTermsOptions extends BaseRequestOptions {
    /** New name of the collection. */
    name?: string;
    /** Term lists to merge into the existing lists of the same languages. */
    termLists?: SpokenTermsEntries[];
}

/**
 * Options for {@link DeepLClient.replaceSpokenTermsList}.
 */
export type ReplaceSpokenTermsListOptions = BaseRequestOptions;

/**
 * Information about a glossary dictionary, including the entry list
 */
export interface MultilingualGlossaryDictionaryEntries {
    /** Language code of the glossary dictionary source terms. */
    readonly sourceLangCode: string;
    /** Language code of the glossary dictionary target terms. */
    readonly targetLangCode: string;
    /** The entries in the glossary dictionary. */
    readonly entries: GlossaryEntries;
}

/**
 * Options for {@link DeepLClient.createMultilingualGlossary} and
 * {@link DeepLClient.createMultilingualGlossaryFromCsv}.
 */
export type CreateMultilingualGlossaryOptions = BaseRequestOptions;

/**
 * Options for {@link DeepLClient.replaceMultilingualGlossaryDictionary} and
 * {@link DeepLClient.replaceMultilingualGlossaryDictionaryFromCsv}.
 */
export type ReplaceMultilingualGlossaryDictionaryOptions = BaseRequestOptions;

/**
 * Options for {@link DeepLClient.updateMultilingualGlossary}. Only the fields that are set are sent.
 */
export interface UpdateMultilingualGlossaryOptions extends BaseRequestOptions {
    /** New name of the glossary. */
    name?: string;
    /**
     * Dictionaries to merge into the glossary: the entries of each are merged into the existing
     * dictionary of the same language pair, which is created if it does not exist.
     */
    dictionaries?: MultilingualGlossaryDictionaryEntries[];
}

/**
 * Information about a pair of languages supported for DeepL glossaries.
 */
export interface GlossaryLanguagePair {
    /**
     * The code of the source language.
     */
    readonly sourceLang: SourceGlossaryLanguageCode;
    /**
     * The code of the target language.
     */
    readonly targetLang: TargetGlossaryLanguageCode;
}

/**
 * Handle to an in-progress document translation.
 */
export interface DocumentHandle {
    /**
     * ID of associated document request.
     */
    readonly documentId: string;

    /**
     * Key of associated document request.
     */
    readonly documentKey: string;
}

export type DocumentStatusCode = 'queued' | 'translating' | 'error' | 'done';

/**
 * Options for methods that poll until an operation completes.
 */
export interface WaitOptions extends RequestOptions {
    /**
     * Maximum time to wait in milliseconds; when it expires, the method rejects with a
     * DeepLError. Status is polled every 5 seconds. If unset, the method waits without limit.
     */
    timeoutMs?: number;
}

/**
 * Status of a document translation request.
 */
export interface DocumentStatus {
    /**
     * ID of the document.
     */
    readonly documentId: string;

    /**
     * One of the status values defined in DocumentStatusCode, or a status this library does not
     * know yet.
     * @see DocumentStatusCode
     */
    readonly status: DocumentStatusCode | (string & Record<never, never>);

    /**
     * Estimated time until document translation completes in seconds, otherwise undefined if
     * unknown.
     */
    readonly secondsRemaining?: number;

    /**
     * Number of characters billed for this document, or undefined if unknown or before translation
     * is complete.
     */
    readonly billedCharacters?: number;

    /**
     * A short description of the error, or undefined if no error has occurred.
     */
    readonly errorMessage?: string;

    /**
     * True if no error has occurred (status is not `'error'`), otherwise false. Note that while
     * the document translation is in progress, this returns true.
     */
    ok(): boolean;

    /**
     * True if the document translation completed successfully, otherwise false.
     */
    done(): boolean;
}

/**
 * Holds the result of a text translation request.
 */
export interface TextResult {
    /**
     * String containing the translated text.
     */
    readonly text: string;

    /**
     * Language code of the detected source language.
     */
    readonly detectedSourceLang: SourceLanguageCode;

    /**
     * Number of characters billed for this text.
     */
    readonly billedCharacters: number;

    /**
     * The translation model type used, if available.
     */
    readonly modelTypeUsed?: string;

    /**
     * The tag handling version used, present when tag handling was requested.
     */
    readonly tagHandlingVersion?: TagHandlingVersion;

    /**
     * How the requested customizations were applied to this text; present only when the request
     * triggers it, e.g. `customizations.onNoMatch` together with glossaries, several translation
     * memories, or `showTranslationMemoryMatches`.
     */
    readonly customizations?: TextResultCustomizations;
}

/** The per-text `customizations` of a {@link TextResult}. Every field is optional. */
export interface TextResultCustomizations {
    /**
     * IDs of the glossaries applied to this text; empty if every glossary was skipped. Returned
     * when the request sets `customizations.onNoMatch` together with glossaries.
     */
    readonly glossaryIds?: string[];
    /** Translation memories of the request that were left out for this text. */
    readonly skippedTranslationMemories?: SkippedTranslationMemory[];
    /** True if the translation memories were too large to search in full. */
    readonly translationMemorySearchCapped?: boolean;
    /**
     * The translation memory segments used in this translation. Returned when the request sets
     * `showTranslationMemoryMatches`; an empty array means nothing from the translation memories
     * reached the translated text.
     */
    readonly translationMemoryMatches?: TranslationMemoryMatch[];
}

/** A translation memory that was left out of a translation. */
export interface SkippedTranslationMemory {
    readonly translationMemoryId?: string;
    /** Why it was left out, e.g. 'not_found' or 'language_pair_not_supported'. */
    readonly reason?: string;
}

/** A translation memory segment used in a translation. */
export interface TranslationMemoryMatch {
    /** ID of the translation memory the segment comes from. */
    readonly translationMemoryId?: string;
    /** ID of the segment in the translation memory. */
    readonly segmentId?: string;
    /** How closely the segment matched the source text, up to 100 (identical). */
    readonly matchScore?: number;
    /**
     * The parts of the translated text that come from the segment. Absent when the request sets
     * `tagHandling`.
     */
    readonly textRanges?: TextRange[];
}

/**
 * A half-open range `[start, end)` of the translated text. The offsets count Unicode code points,
 * not JavaScript string (UTF-16) indices, and are passed through unchanged from the API: for text
 * outside the Basic Multilingual Plane, such as emoji, convert them before using `text.slice()`,
 * e.g. `Array.from(text).slice(start, end).join('')`.
 */
export interface TextRange {
    /** Offset of the first code point of the range. */
    readonly start: number;
    /** Offset after the last code point of the range. */
    readonly end: number;
}

/**
 * Options that can be specified when rephrasing text with `rephraseText()`.
 */
export interface RephraseTextOptions extends BaseRequestOptions {
    /** Writing style of the rephrased text, see `WritingStyle`. Cannot be combined with `tone`. */
    writingStyle?: string;
    /** Tone of the rephrased text, see `WritingTone`. Cannot be combined with `writingStyle`. */
    tone?: string;
}

/**
 * Options that can be specified when correcting text with `correctText()`.
 */
export type CorrectTextOptions = BaseRequestOptions;

/**
 * Holds the result of a text rephrasing request.
 */
export interface WriteResult {
    /**
     * String containing the improved text.
     */
    readonly text: string;

    /**
     * Language code of the detected source language.
     */
    readonly detectedSourceLang: SourceLanguageCode;

    /**
     * Language code of the target language from the request.
     */
    readonly targetLang: string;
}

/**
 * Custom instruction for a style rule.
 */
export interface CustomInstruction {
    /** Unique ID of the custom instruction. */
    readonly id: string;
    /** Label for the custom instruction. */
    readonly label: string;
    /** Prompt text for the custom instruction. */
    readonly prompt: string;
    /** Optional source language code for the custom instruction. */
    readonly sourceLanguage?: string;
}

/** Options for {@link DeepLClient.createStyleRule}. */
export type CreateStyleRuleOptions = BaseRequestOptions;

/** Options for {@link DeepLClient.updateStyleRuleName}. */
export type UpdateStyleRuleNameOptions = BaseRequestOptions;

/** Options for {@link DeepLClient.updateStyleRuleConfiguredRules}. */
export type UpdateStyleRuleConfiguredRulesOptions = BaseRequestOptions;

/** Options for {@link DeepLClient.createStyleRuleCustomInstruction}. */
export type CreateStyleRuleCustomInstructionOptions = BaseRequestOptions;

/** Options for {@link DeepLClient.updateStyleRuleCustomInstruction}. */
export type UpdateStyleRuleCustomInstructionOptions = BaseRequestOptions;

/**
 * Information about a style rule list.
 */
export interface StyleRuleInfo {
    /** Unique ID assigned to the style rule list. */
    readonly styleId: StyleId;
    /** User-defined name assigned to the style rule list. */
    readonly name: string;
    /** Time when the style rule list was created. */
    readonly creationTime: Date;
    /** Time when the style rule list was last updated. */
    readonly updatedTime: Date;
    /** Language code for the style rule list. */
    readonly language: string;
    /** Version number of the style rule list. */
    readonly version: number;
    /**
     * The predefined rules that have been enabled, as returned by the API: a map from category
     * (e.g. `dates_and_times`) to a map from rule to its setting, both with the API's
     * snake_case names.
     */
    readonly configuredRules?: Record<string, Record<string, string>>;
    /** Optional list of custom instructions. */
    readonly customInstructions?: CustomInstruction[];
}

/**
 * Information about a style profile: a named set of linked glossaries, style rule lists and
 * translation memories.
 */
export interface StyleProfile {
    /** Unique ID assigned to the style profile. */
    readonly styleProfileId: string;
    /** User-defined name of the style profile. */
    readonly name: string;
    /** Free-text description; undefined if the style profile has none. */
    readonly description?: string;
    /** The industry the style profile is written for; undefined if the style profile has none. */
    readonly industry?: string;
    /** IDs of the linked glossaries, highest priority first. */
    readonly glossaryIds: string[];
    /** IDs of the linked style rule lists. */
    readonly styleRuleIds: string[];
    /** IDs of the linked translation memories. */
    readonly translationMemoryIds: string[];
    /** Whether the order of glossaryIds sets the priority of the glossaries. */
    readonly glossaryPriorityOrderEnabled: boolean;
    /** Time when the style profile was created. */
    readonly creationTime: Date;
    /** Time when the style profile was last updated. */
    readonly updatedTime: Date;
}

/**
 * Options for createStyleProfile(). An option left undefined is not sent. An empty string or
 * empty array is sent as given.
 */
export interface CreateStyleProfileOptions extends BaseRequestOptions {
    /** Free-text description of the style profile. In an update, '' clears it. */
    description?: string;
    /** The industry the style profile is written for. In an update, '' clears it. */
    industry?: string;
    /**
     * Glossaries to link, as IDs or GlossaryInfo / MultilingualGlossaryInfo objects, highest
     * priority first. In an update, the array replaces the linked glossaries in full; [] unlinks
     * all of them. Elements are sent as given; the API rejects invalid IDs.
     */
    glossaryIds?: (GlossaryId | GlossaryInfo | MultilingualGlossaryInfo)[];
    /**
     * Style rule lists to link, as IDs or StyleRuleInfo objects. In an update, the array replaces
     * the linked style rule lists in full; [] unlinks all of them. Elements are sent as given;
     * the API rejects invalid IDs.
     */
    styleRuleIds?: (StyleId | StyleRuleInfo)[];
    /**
     * Translation memories to link, as IDs or TranslationMemoryInfo objects. In an update, the
     * array replaces the linked translation memories in full; [] unlinks all of them. Elements
     * are sent as given; the API rejects invalid IDs.
     */
    translationMemoryIds?: (TranslationMemoryId | TranslationMemoryInfo)[];
    /** Whether the order of glossaryIds sets the priority of the glossaries. */
    glossaryPriorityOrderEnabled?: boolean;
}

/**
 * Options for updateStyleProfile(). Options left undefined are not changed.
 */
export interface UpdateStyleProfileOptions extends CreateStyleProfileOptions {
    /** New name of the style profile. */
    name?: string;
}

/**
 * Information about a translation memory.
 */
export interface TranslationMemoryInfo {
    readonly translationMemoryId: TranslationMemoryId;
    readonly name: string;
    readonly sourceLanguage: string;
    readonly targetLanguages: string[];
    readonly segmentCount: number;
    /** Undefined if the API did not provide the timestamp. */
    readonly creationTime?: Date;
    /** Undefined if the API did not provide the timestamp. */
    readonly updatedTime?: Date;
}

/**
 * A target-language translation attached to a translation memory source segment.
 */
export interface TranslationMemoryTargetSegment {
    readonly targetSegmentId: string;
    readonly targetLanguage: string;
    readonly targetText: string;
    readonly creationTime?: Date;
    readonly updatedTime?: Date;
    readonly lastUsedTime?: Date;
}

/**
 * A source segment of a translation memory and its translations.
 */
export interface TranslationMemorySegment {
    readonly sourceSegmentId: string;
    readonly sourceText: string;
    readonly targets: TranslationMemoryTargetSegment[];
    readonly creationTime?: Date;
    readonly updatedTime?: Date;
    readonly lastUsedTime?: Date;
}

/**
 * One page of translation memory segments.
 */
export interface TranslationMemorySegments {
    readonly segments: TranslationMemorySegment[];
    /**
     * Total number of segments stored in the translation memory. This is translation-memory-level
     * metadata and is not reduced by filterText.
     */
    readonly segmentCount: number;
    /**
     * Opaque cursor to pass as pageCursor to fetch the next page, or undefined on the last page.
     */
    readonly nextPageCursor?: string;
}

/**
 * Options for listing the segments of a translation memory.
 */
export interface TranslationMemorySegmentsOptions extends RequestOptions {
    /** Maximum segments per page (1-100, defaults to 50). */
    pageSize?: number;
    /** Cursor from a previous response; omit on the first call. */
    pageCursor?: string;
    /** Substring filter across source and target text, at least 2 characters. */
    filterText?: string;
    /** Whether filterText is case-sensitive, defaults to false. */
    filterCaseSensitive?: boolean;
}

/**
 * A newly created translation memory import job. The TMX file must be uploaded to uploadUrl before
 * expiresAt; processing starts automatically once the upload is detected.
 */
export interface TranslationMemoryImport {
    readonly jobId: string;
    readonly uploadUrl: string;
    readonly expiresAt?: Date;
}

/**
 * A translation memory export job.
 */
export interface TranslationMemoryExport {
    readonly jobId: string;
    readonly translationMemoryId?: string;
    /** True if the API reused a previously completed export instead of starting a new one. */
    readonly reusedExisting: boolean;
}

/**
 * Status of a translation memory import or export job, one of 'awaiting_input', 'processing',
 * 'completed', 'failed' or 'expired'.
 */
export type TranslationMemoryJobStatus =
    | 'awaiting_input'
    | 'processing'
    | 'completed'
    | 'failed'
    | 'expired';

/**
 * The outcome of a translation memory import or export job.
 */
export interface TranslationMemoryJobResult {
    /** One of TranslationMemoryJobStatus, or a status this library does not know yet. */
    readonly status: TranslationMemoryJobStatus | (string & Record<never, never>);
    /** Human-readable action the caller must take, set while the job waits on the caller. */
    readonly requiredAction?: string;
    /** Download URL of the exported TMX file, set once an export completes. */
    readonly downloadUrl?: string;
    readonly expiresAt?: Date;
    /** Error description, set when the job failed. */
    readonly errorMessage?: string;
    /** ID of the translation memory created by a completed import. */
    readonly translationMemoryId?: string;
    /** Number of segments an import skipped. */
    readonly skippedSegmentCount?: number;
}

/**
 * Status of a translation memory import or export job.
 */
export interface TranslationMemoryJob {
    readonly jobId: string;
    readonly operation: 'import' | 'export';
    readonly product: string;
    /** Results of the job; the API returns exactly one. */
    readonly results: TranslationMemoryJobResult[];
    /** Time the job was created. */
    readonly creationTime: Date;
    /** Time the job was last updated. */
    readonly updatedTime: Date;
    /** Translation memory an export job reads from. */
    readonly translationMemoryId?: string;
    /** Display name an import job assigns to the new translation memory. */
    readonly displayName?: string;
    /** MIME type declared for an import job's file. */
    readonly sourceContentType?: string;
    /** Size in bytes declared for an import job's file. */
    readonly sourceContentLength?: number;
    /** The entry of results (the API returns exactly one), or undefined if there is none. */
    readonly result?: TranslationMemoryJobResult;
    /** Status of result, or undefined if there is no result. */
    readonly status?: TranslationMemoryJobStatus | (string & Record<never, never>);

    /**
     * True if the job completed successfully (status is 'completed'), otherwise false.
     */
    done(): boolean;

    /**
     * True if the job has not failed (status is not 'failed' or 'expired'), otherwise false. Note
     * that while the job is in progress, this returns true.
     */
    ok(): boolean;
}

/**
 * Options for {@link DeepLClient.createTranslationMemoryImport}.
 */
export interface CreateTranslationMemoryImportOptions extends BaseRequestOptions {
    /** MIME type of the file, sent as source_file.content_type; the API defaults to 'application/xml'. */
    contentType?: string;
    /** Name of the resulting translation memory; the API defaults to the file name. */
    displayName?: string;
}

/**
 * Options for {@link DeepLClient.importTranslationMemoryFromFilepath}.
 */
export interface ImportTranslationMemoryOptions
    extends CreateTranslationMemoryImportOptions,
        WaitOptions {
    /**
     * File name sent to the API, required when the input is a Buffer or stream unless displayName
     * is set (then used as the file name). Defaults to the base name of the input path.
     */
    fileName?: string;
}

/**
 * Information about an example document. Only fully imported documents are listed; the content of
 * an example document cannot be retrieved.
 */
export interface ExampleDocumentInfo {
    readonly exampleDocumentId: ExampleDocumentId;
    readonly name: string;
    /** Language detected during the import; the document applies to translations into it. */
    readonly sourceLanguage: string;
    /** Undefined if the API did not provide the timestamp. */
    readonly creationTime?: Date;
}

/**
 * A newly created example document import job. The file must be uploaded to uploadUrl before
 * expiresAt; processing starts automatically once the upload is detected.
 */
export interface ExampleDocumentImport {
    readonly jobId: string;
    readonly uploadUrl: string;
    readonly expiresAt?: Date;
}

/**
 * Status of an example document import job, one of 'awaiting_input', 'processing', 'completed',
 * 'failed' or 'expired'.
 */
export type ExampleDocumentJobStatus =
    | 'awaiting_input'
    | 'processing'
    | 'completed'
    | 'failed'
    | 'expired';

/**
 * The outcome of an example document import job.
 */
export interface ExampleDocumentJobResult {
    /** One of ExampleDocumentJobStatus, or a status this library does not know yet. */
    readonly status: ExampleDocumentJobStatus | (string & Record<never, never>);
    /** Human-readable action the caller must take, set while the job waits on the caller. */
    readonly requiredAction?: string;
    /** Error description, set when the job failed. */
    readonly errorMessage?: string;
    /** ID of the example document created by a completed import. */
    readonly exampleDocumentId?: string;
    /** Number of chunks a completed import skipped; a non-zero value is not a failure. */
    readonly skippedChunkCount?: number;
}

/**
 * Status of an example document import job.
 */
export interface ExampleDocumentJob {
    readonly jobId: string;
    /** The job's operation; 'import' for every job today. */
    readonly operation: string;
    readonly product: string;
    /** Results of the job; the API returns exactly one. */
    readonly results: ExampleDocumentJobResult[];
    /** Time the job was created. */
    readonly creationTime: Date;
    /** Time the job was last updated. */
    readonly updatedTime: Date;
    /** Display name the job assigns to the new example document. */
    readonly displayName?: string;
    /** MIME type declared for the job's file. */
    readonly sourceContentType?: string;
    /** Size in bytes declared for the job's file. */
    readonly sourceContentLength?: number;
    /** The entry of results (the API returns exactly one), or undefined if there is none. */
    readonly result?: ExampleDocumentJobResult;
    /** Status of result, or undefined if there is no result. */
    readonly status?: ExampleDocumentJobStatus | (string & Record<never, never>);
    /** ID of the example document created by the job, set once the import completed. */
    readonly exampleDocumentId?: string;

    /**
     * True if the job completed successfully (status is 'completed'), otherwise false.
     */
    done(): boolean;

    /**
     * True if the job has not failed (status is not 'failed' or 'expired'), otherwise false. Note
     * that while the job is in progress, this returns true.
     */
    ok(): boolean;
}

/**
 * Options for {@link DeepLClient.createExampleDocumentImport}.
 */
export interface CreateExampleDocumentImportOptions extends BaseRequestOptions {
    /** MIME type of the file, sent as source_file.content_type only when set. */
    contentType?: string;
    /** Name of the resulting example document; the API defaults to the file name. */
    displayName?: string;
}

/**
 * Options for {@link DeepLClient.importExampleDocumentFromFilepath}.
 */
export interface ImportExampleDocumentOptions
    extends CreateExampleDocumentImportOptions,
        WaitOptions {
    /**
     * File name sent to the API, required when the input is a Buffer or stream unless displayName
     * is set (then used as the file name). Its extension decides how the file is read. Defaults to
     * the base name of the input path.
     */
    fileName?: string;
}

/**
 * A feature of a DeepL API resource, as returned by `DeepLClient.getLanguageResources()`.
 */
export interface ResourceFeature {
    /** Feature identifier, matching the feature keys reported per language, e.g. 'glossary'. */
    readonly name: string;
    /** If true, the source language must support this feature. False when the API omits it. */
    readonly needsSourceSupport: boolean;
    /** If true, the target language must support this feature. False when the API omits it. */
    readonly needsTargetSupport: boolean;
}

/**
 * A DeepL API resource and the features it supports, as returned by
 * `DeepLClient.getLanguageResources()`.
 */
export interface LanguageResource {
    /** Resource identifier, e.g. 'translate_text' or 'glossary'. */
    readonly name: string;
    /** Features supported by this resource, keyed by feature name. */
    readonly features: Record<string, ResourceFeature>;
}

/**
 * DeepL API resource that languages can be queried for with `DeepLClient.getLanguagesForResource()`.
 * Any other string is accepted and sent unchanged, e.g. a resource the API adds later.
 */
export type LanguageResourceName =
    | 'translate_text'
    | 'translate_document'
    | 'glossary'
    | 'voice'
    | 'write'
    | 'style_rules'
    | 'translation_memory'
    | (string & Record<never, never>);

/**
 * Additional languages and features to include in the `DeepLClient.getLanguagesForResource()` response:
 * - 'beta': languages and features in beta, in addition to stable ones.
 * - 'external': features that rely on third-party service providers.
 * Any other string is accepted and sent unchanged.
 */
export type LanguageInclude = 'beta' | 'external' | (string & Record<never, never>);

/**
 * Options for `DeepLClient.getLanguagesForResource()`.
 */
export interface GetLanguagesForResourceOptions extends RequestOptions {
    /** Additional languages and features to include. By default only stable ones are returned. */
    include?: LanguageInclude[];
}

/**
 * Support information for a feature of a language, as returned by `DeepLClient.getLanguagesForResource()`.
 */
export interface LanguageFeature {
    /** Availability status of this feature for this language, e.g. 'stable' or 'beta'. */
    readonly status: string;
}

/**
 * A language supported by a DeepL API resource, as returned by `DeepLClient.getLanguagesForResource()`.
 */
export interface LanguageSupport {
    /** Language code (BCP 47), e.g. 'de' or 'en-US'. */
    readonly code: string;
    /** Name of the language in English. */
    readonly name: string;
    /** Availability status of this language, e.g. 'stable' or 'beta'. */
    readonly status: string;
    /** True if this language can be used as a source language with the queried resource. */
    readonly usableAsSource: boolean;
    /** True if this language can be used as a target language with the queried resource. */
    readonly usableAsTarget: boolean;
    /** Features supported for this language with the queried resource, keyed by feature name. */
    readonly features: Record<string, LanguageFeature>;
}

/**
 * Options that can be specified when constructing a DeepLAdminClient.
 */
export interface DeepLAdminClientOptions extends HttpClientOptions {
    /**
     * Base URL of the DeepL API, can be overridden for example for testing purposes. Must be an
     * absolute http/https URL; a path prefix is kept. Defaults to https://api.deepl.com, as the
     * Admin API is only available there.
     */
    serverUrl?: string;
}

/**
 * Grouping of the `DeepLAdminClient.getUsageAnalytics()` report:
 * - 'key': usage per API key, see {@link AdminUsageReport.keyUsages}.
 * - 'key_and_day': usage per API key and day, see {@link AdminUsageReport.keyAndDayUsages}.
 * Other strings are sent unchanged.
 */
export type AdminUsageGroupBy = 'key' | 'key_and_day' | (string & Record<never, never>);

/**
 * Aggregation of the `DeepLAdminClient.getCustomTagUsageAnalytics()` report:
 * - 'period': usage over the entire date range.
 * - 'day': usage per day.
 * Other strings are sent unchanged.
 */
export type CustomTagUsageAggregateBy = 'period' | 'day' | (string & Record<never, never>);

/**
 * Grouping of the `DeepLAdminClient.getLanguagePairUsageAnalytics()` report:
 * - 'key': usage per language pair and API key.
 * Other strings, such as a comma-separated list of dimensions, are sent unchanged.
 */
export type LanguagePairUsageGroupBy = 'key' | (string & Record<never, never>);

/**
 * Options for `DeepLAdminClient.createDeveloperKey()`.
 */
export interface CreateDeveloperKeyOptions extends BaseRequestOptions {
    /** Label for the new key. The API uses "DeepL API Key" if omitted. */
    label?: string;
}

/**
 * Options for `DeepLAdminClient.deactivateDeveloperKey()`.
 */
export type DeactivateDeveloperKeyOptions = BaseRequestOptions;

/**
 * Options for `DeepLAdminClient.renameDeveloperKey()`.
 */
export type RenameDeveloperKeyOptions = BaseRequestOptions;

/**
 * Options for `DeepLAdminClient.setDeveloperKeyUsageLimits()`.
 */
export type SetDeveloperKeyUsageLimitsOptions = BaseRequestOptions;

/**
 * Usage limits of a developer key. A null limit means unlimited.
 */
export interface DeveloperKeyUsageLimits {
    /** Maximum number of characters per usage period, or null if unlimited. */
    readonly characters: number | null;
    /** Maximum number of speech-to-text milliseconds per usage period, or null if unlimited. */
    readonly speechToTextMilliseconds: number | null;
    /** Maximum number of speech-to-speech milliseconds per usage period, or null if unlimited. */
    readonly speechToSpeechMilliseconds: number | null;
}

/**
 * Usage limits to change with `DeepLAdminClient.setDeveloperKeyUsageLimits()`. Omitted limits keep
 * their current value, null removes a limit and 0 blocks that usage.
 */
export interface DeveloperKeyUsageLimitsUpdate {
    /**
     * Maximum number of characters per usage period across text translation, document translation
     * and text improvement.
     */
    characters?: number | null;
    /** Maximum number of speech-to-text milliseconds per usage period. */
    speechToTextMilliseconds?: number | null;
    /** Maximum number of speech-to-speech milliseconds per usage period. */
    speechToSpeechMilliseconds?: number | null;
}

/**
 * Information about a developer API key, as returned by the Admin API.
 */
export interface DeveloperKey {
    /** Unique ID of the key. */
    readonly keyId: string;
    /** Label assigned to the key, undefined if the API returned none. */
    readonly label?: string;
    /** Time when the key was created. */
    readonly creationTime?: Date;
    /** Time when the key was deactivated, undefined if the key is active. */
    readonly deactivatedTime?: Date;
    /** True if the key is deactivated. */
    readonly isDeactivated: boolean;
    /** Usage limits configured for the key, undefined if the API returned none. */
    readonly usageLimits?: DeveloperKeyUsageLimits;
}

/**
 * Usage totals in an admin usage analytics report.
 */
export interface AdminUsageBreakdown {
    readonly totalCharacters: number;
    readonly textTranslationCharacters: number;
    readonly documentTranslationCharacters: number;
    readonly textImprovementCharacters: number;
    readonly speechToTextMinutes: number;
    /** Speech-to-speech usage in minutes, undefined if the API did not report it. */
    readonly speechToSpeechMinutes?: number;
}

/**
 * Usage of a single API key in an admin usage analytics report.
 */
export interface KeyUsage {
    /** Masked API key. */
    readonly apiKey: string;
    /** Label of the API key, undefined if the API returned none. */
    readonly apiKeyLabel?: string;
    /** Usage of the API key. */
    readonly usage: AdminUsageBreakdown;
    /** Day of the usage, defined only when grouped by key and day. */
    readonly usageDate?: Date;
}

/**
 * Admin usage analytics report for a date range, as returned by
 * `DeepLAdminClient.getUsageAnalytics()`.
 */
export interface AdminUsageReport {
    /** Usage totals over the whole date range, undefined if the API did not report them. */
    readonly totalUsage?: AdminUsageBreakdown;
    /** First day of the report period, at UTC midnight; undefined if the API did not report it. */
    readonly startDate?: Date;
    /** Last day of the report period, at UTC midnight; undefined if the API did not report it. */
    readonly endDate?: Date;
    /** Grouping as reported by the API, if any: the raw string, for example 'keyAndDay'. */
    readonly groupBy?: string;
    /** Usage per key when grouped by 'key', otherwise empty. */
    readonly keyUsages: KeyUsage[];
    /** Usage per key and day when grouped by 'key_and_day', otherwise empty. */
    readonly keyAndDayUsages: KeyUsage[];
}

/**
 * Usage totals for a custom tag.
 */
export interface CustomTagUsageBreakdown {
    readonly totalCharacters: number;
    readonly textTranslationCharacters: number;
    readonly textImprovementCharacters: number;
    readonly speechToTextMinutes: number;
    /** Speech-to-speech usage in minutes, undefined if the API did not report it. */
    readonly speechToSpeechMinutes?: number;
}

/**
 * Usage of a single custom tag.
 */
export interface CustomTagUsage {
    readonly customTag: string;
    readonly breakdown: CustomTagUsageBreakdown;
    /** Day of the usage, defined only when aggregated by 'day'. */
    readonly usageDate?: Date;
}

/**
 * Custom tag usage analytics report for a date range, as returned by
 * `DeepLAdminClient.getCustomTagUsageAnalytics()`.
 */
export interface CustomTagUsageReport {
    /** Aggregation reported by the API. */
    readonly aggregateBy?: string;
    /** First day of the report period, at UTC midnight; undefined if the API did not report it. */
    readonly startDate?: Date;
    /** Last day of the report period, at UTC midnight; undefined if the API did not report it. */
    readonly endDate?: Date;
    /** Page number to request the next page, or undefined if this is the last page. */
    readonly nextPage?: number;
    /** Usage entries per custom tag. */
    readonly usage: CustomTagUsage[];
}

/**
 * Usage of a single language pair in a language pair usage analytics report.
 */
export interface LanguagePairUsage {
    /** Source language code, for example 'en'. */
    readonly sourceLanguage: string;
    /** Target language code, for example 'ja'. */
    readonly targetLanguage: string;
    /**
     * Masked API key, defined only when grouped by 'key'; '-' for keys no longer on the account.
     */
    readonly apiKey?: string;
    /**
     * Label of the API key, defined only when grouped by 'key'; 'unknown' for keys no longer on
     * the account.
     */
    readonly apiKeyLabel?: string;
    /** Day of the usage, defined only when aggregated by 'day'. */
    readonly usageDate?: Date;
    /**
     * Usage of the language pair, limited to the API key and day of this entry when the report
     * is grouped by key or aggregated by day.
     */
    readonly usage: AdminUsageBreakdown;
}

/**
 * Language pair usage analytics report for a date range, as returned by
 * `DeepLAdminClient.getLanguagePairUsageAnalytics()`.
 */
export interface LanguagePairUsageReport {
    /** Grouping dimensions reported by the API, for example ['key']; empty if not grouped. */
    readonly groupBy: string[];
    /** Aggregation reported by the API. */
    readonly aggregateBy?: string;
    /** First day of the report period, at UTC midnight; undefined if the API did not report it. */
    readonly startDate?: Date;
    /** Last day of the report period, at UTC midnight; undefined if the API did not report it. */
    readonly endDate?: Date;
    /** Page number to request the next page, or undefined if this is the last page. */
    readonly nextPage?: number;
    /** Usage entries per language pair; empty for accounts without language pair-level data. */
    readonly languagePairUsages: LanguagePairUsage[];
}
