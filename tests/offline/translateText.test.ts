// Copyright 2022 DeepL SE (https://www.deepl.com)
// Use of this source code is governed by an MIT
// license that can be found in the LICENSE file.

import * as deepl from 'deepl-node';

import nock from 'nock';

import { makeDeeplClient, serverUrl } from './client';

const translation = {
    translations: [{ detected_source_language: 'EN', text: 'out', billed_characters: 3 }],
};
const baseBody = { text: ['abc'], target_lang: 'de', show_billed_characters: true };

/** Declares a POST /v2/translate that expects exactly this body. */
function expectTranslateBody(body: nock.DataMatcherMap, reply: object = translation) {
    return nock(serverUrl).post('/v2/translate', body).reply(200, reply);
}

describe('DeepLClient.translateText', () => {
    it('sends the text, the target language and the billed characters flag as JSON', async () => {
        nock(serverUrl, {
            reqheaders: { authorization: 'DeepL-Auth-Key k', 'content-type': 'application/json' },
        })
            .post('/v2/translate', baseBody)
            .reply(200, translation);

        await makeDeeplClient().translateText('abc', null, 'de');
    });

    it('accepts a target language held in a string variable', async () => {
        expectTranslateBody({ ...baseBody, target_lang: 'de-AT' });
        const targets: string[] = ['de-AT'];

        await makeDeeplClient().translateText('abc', null, targets[0]);
    });

    it('parses the detected language, billed characters and model type', async () => {
        expectTranslateBody(baseBody, {
            translations: [
                {
                    detected_source_language: 'PT',
                    text: 'out',
                    billed_characters: 7,
                    model_type_used: 'quality_optimized',
                },
            ],
        });

        const result = await makeDeeplClient().translateText('abc', null, 'de');

        expect(result).toEqual({
            text: 'out',
            detectedSourceLang: 'pt',
            billedCharacters: 7,
            modelTypeUsed: 'quality_optimized',
        });
    });

    it('parses tag_handling_version, and leaves it undefined when it is not a string', async () => {
        const reply = (version: unknown) => ({
            translations: [
                {
                    detected_source_language: 'EN',
                    text: 'out',
                    billed_characters: 3,
                    tag_handling_version: version,
                },
            ],
        });
        expectTranslateBody(baseBody, reply('v2'));
        expectTranslateBody(baseBody, reply(2));
        const client = makeDeeplClient();

        expect((await client.translateText('abc', null, 'de')).tagHandlingVersion).toBe('v2');
        expect((await client.translateText('abc', null, 'de')).tagHandlingVersion).toBeUndefined();
    });

    it('sends every text of an array and parses one result per text', async () => {
        expectTranslateBody(
            { ...baseBody, text: ['a', 'b'] },
            {
                translations: [
                    { detected_source_language: 'EN', text: 'A', billed_characters: 1 },
                    { detected_source_language: 'FR', text: 'B', billed_characters: 1 },
                ],
            },
        );

        const results = await makeDeeplClient().translateText(['a', 'b'], null, 'de');

        expect(results.map((result) => result.detectedSourceLang)).toEqual(['en', 'fr']);
    });

    it('sends language codes in standard case', async () => {
        expectTranslateBody({ ...baseBody, source_lang: 'en', target_lang: 'en-US' });

        await makeDeeplClient().translateText(
            'abc',
            <deepl.SourceLanguageCode>'eN',
            <deepl.TargetLanguageCode>'EN-us',
        );
    });

    it('sends no source_lang for an undefined source language, like null', async () => {
        // nock matches the exact body, so a source_lang field would fail the match.
        expectTranslateBody(baseBody);

        await makeDeeplClient().translateText('abc', undefined as unknown as null, 'de');
    });

    it.each([
        ['less', 'less'],
        ['more', 'more'],
        ['prefer_less', 'prefer_less'],
        ['prefer_more', 'prefer_more'],
        ['default', 'default'],
        ['MORE', 'more'],
    ])('sends formality %s as %s', async (formality, sent) => {
        expectTranslateBody({ ...baseBody, formality: sent });

        await makeDeeplClient().translateText('abc', null, 'de', {
            formality: <deepl.Formality>formality,
        });
    });

    it.each([
        ['off', '0'],
        ['nonewlines', 'nonewlines'],
        ['OFF', '0'],
        ['1', '1'],
        ['0', '0'],
    ])('sends splitSentences %s as %s', async (splitSentences, sent) => {
        expectTranslateBody({ ...baseBody, split_sentences: sent });

        await makeDeeplClient().translateText('abc', null, 'de', {
            splitSentences: <deepl.SentenceSplittingMode>splitSentences,
        });
    });

    it('does not change the splitSentences value of the caller options', async () => {
        expectTranslateBody({ ...baseBody, split_sentences: '0' });
        const options: deepl.TranslateTextOptions = { splitSentences: 'OFF' };

        await makeDeeplClient().translateText('abc', null, 'de', options);

        expect(options.splitSentences).toBe('OFF');
    });

    it('sends enum option values that are not listed in their types', async () => {
        expectTranslateBody({
            ...baseBody,
            formality: 'future_formality',
            split_sentences: 'future_mode',
            tag_handling: 'future_markup',
            tag_handling_version: 'v3',
            model_type: 'future_model',
        });

        await makeDeeplClient().translateText('abc', null, 'de', {
            formality: 'future_formality',
            splitSentences: 'future_mode',
            tagHandling: 'future_markup',
            tagHandlingVersion: 'v3',
            modelType: 'future_model',
        });
    });

    it.each([
        [true, true],
        [false, false],
    ])('sends preserveFormatting %s as %s', async (preserveFormatting, sent) => {
        expectTranslateBody({ ...baseBody, preserve_formatting: sent });

        await makeDeeplClient().translateText('abc', null, 'de', { preserveFormatting });
    });

    it('sends the tag handling options', async () => {
        expectTranslateBody({
            ...baseBody,
            tag_handling: 'xml',
            tag_handling_version: 'v2',
            outline_detection: false,
            non_splitting_tags: ['span', 'em'],
            splitting_tags: ['title', 'par'],
            ignore_tags: ['raw', 'code'],
        });

        await makeDeeplClient().translateText('abc', null, 'de', {
            tagHandling: 'xml',
            tagHandlingVersion: 'v2',
            outlineDetection: false,
            nonSplittingTags: 'span, em',
            splittingTags: ['title', 'par'],
            ignoreTags: ['raw', 'code'],
        });
    });

    it('sends context and model type', async () => {
        expectTranslateBody({
            ...baseBody,
            context: 'a knife',
            model_type: 'latency_optimized',
        });

        await makeDeeplClient().translateText('abc', null, 'de', {
            context: 'a knife',
            modelType: 'latency_optimized',
        });
    });

    it('sends custom_instructions as an array', async () => {
        expectTranslateBody({ ...baseBody, custom_instructions: ['Be brief', 'Use "Sie"'] });

        await makeDeeplClient().translateText('abc', null, 'de', {
            customInstructions: ['Be brief', 'Use "Sie"'],
        });
    });

    it('sends no custom_instructions parameter for an empty array', async () => {
        expectTranslateBody(baseBody);

        await makeDeeplClient().translateText('abc', null, 'de', { customInstructions: [] });
    });

    it('sends the style rule ID of a StyleRuleInfo', async () => {
        expectTranslateBody({ ...baseBody, style_id: 'style-1' });

        await makeDeeplClient().translateText('abc', null, 'de', {
            styleRule: <deepl.StyleRuleInfo>{ styleId: 'style-1' },
        });
    });

    it('sends the style profile ID of a string and of a StyleProfile', async () => {
        expectTranslateBody({ ...baseBody, style_profile_id: 'sp-1' });
        expectTranslateBody({ ...baseBody, style_profile_id: 'sp-2' });
        const client = makeDeeplClient();

        await client.translateText('abc', null, 'de', { styleProfile: 'sp-1' });
        await client.translateText('abc', null, 'de', {
            styleProfile: <deepl.StyleProfile>{ styleProfileId: 'sp-2' },
        });
    });

    it('sends no style_profile_id when styleProfile is unset', async () => {
        let sent: Record<string, unknown> = {};
        nock(serverUrl)
            .post('/v2/translate', (body) => {
                sent = body;
                return true;
            })
            .reply(200, translation);

        await makeDeeplClient().translateText('abc', null, 'de', { styleRule: 'style-1' });

        expect(sent).toEqual({ ...baseBody, style_id: 'style-1' });
    });

    it('throws for a styleProfile object without an ID', async () => {
        await expect(
            makeDeeplClient().translateText('abc', null, 'de', {
                styleProfile: <deepl.StyleProfile>{},
            }),
        ).rejects.toThrow(deepl.DeepLError);
    });

    it('sends the translation memory ID and threshold', async () => {
        expectTranslateBody({
            ...baseBody,
            translation_memory_id: 'tm-1',
            translation_memory_threshold: 80,
        });

        await makeDeeplClient().translateText('abc', null, 'de', {
            translationMemory: <deepl.TranslationMemoryInfo>{ translationMemoryId: 'tm-1' },
            translationMemoryThreshold: 80,
        });
    });

    it('sends the glossary ID of a glossary and of a glossary ID string', async () => {
        expectTranslateBody({ ...baseBody, source_lang: 'en', glossary_id: 'g-1' });
        expectTranslateBody({ ...baseBody, source_lang: 'en', glossary_id: 'g-2' });
        const client = makeDeeplClient();

        await client.translateText('abc', 'en', 'de', {
            glossary: <deepl.GlossaryInfo>{ glossaryId: 'g-1' },
        });
        await client.translateText('abc', 'en', 'de', { glossary: 'g-2' });
    });

    it('sends glossaryIds as an array', async () => {
        expectTranslateBody({ ...baseBody, source_lang: 'en', glossary_ids: ['g-1', 'g-2'] });

        await makeDeeplClient().translateText('abc', 'en', 'de', {
            glossaryIds: ['g-1', <deepl.GlossaryInfo>{ glossaryId: 'g-2' }],
        });
    });

    it('sends extraBodyParameters, which override standard parameters', async () => {
        expectTranslateBody({ ...baseBody, target_lang: 'fr', 'my-extra-parameter': 'v' });

        await makeDeeplClient().translateText('abc', null, 'de', {
            extraBodyParameters: { target_lang: 'fr', 'my-extra-parameter': 'v' },
        });
    });

    it('sends typed extraBodyParameters with their JSON types', async () => {
        expectTranslateBody({
            ...baseBody,
            show_billed_characters: false,
            translation_memory_id: 'tm-1',
            translation_memory_threshold: 80,
            beta_tags: ['a', 'b'],
        });

        await makeDeeplClient().translateText('abc', null, 'de', {
            extraBodyParameters: {
                show_billed_characters: false,
                translation_memory_id: 'tm-1',
                translation_memory_threshold: 80,
                beta_tags: ['a', 'b'],
            },
        });
    });

    it('sends a null extraBodyParameters value as JSON null and ignores undefined', async () => {
        expectTranslateBody({
            text: ['abc'],
            target_lang: 'de',
            source_lang: 'en',
            show_billed_characters: null,
        });

        await makeDeeplClient().translateText('abc', 'en', 'de', {
            extraBodyParameters: { show_billed_characters: null, source_lang: undefined },
        });
    });

    it('sends extraBodyParameters once, replacing parameters the SDK sets after the languages', async () => {
        expectTranslateBody({
            text: 'replaced',
            target_lang: 'de',
            show_billed_characters: '0',
            split_sentences: 'nonewlines',
            style_id: 'style-2',
        });

        await makeDeeplClient().translateText('abc', null, 'de', {
            splitSentences: 'off',
            styleRule: 'style-1',
            extraBodyParameters: {
                text: 'replaced',
                show_billed_characters: '0',
                split_sentences: 'nonewlines',
                style_id: 'style-2',
            },
        });
    });

    it.each([[''], [[''] as unknown as string], [['ok', ''] as unknown as string]])(
        'throws ArgumentError when a text is empty: %p',
        async (texts) => {
            const error = await makeDeeplClient()
                .translateText(texts, null, 'de')
                .catch((e) => e);
            expect(error).toBeInstanceOf(deepl.ArgumentError);
            expect(error.message).toMatch(/texts parameter/);
        },
    );

    it('throws ArgumentError when the target language is empty', async () => {
        await expect(
            makeDeeplClient().translateText('abc', null, <deepl.TargetLanguageCode>''),
        ).rejects.toThrow(deepl.ArgumentError);
    });

    it('throws ArgumentError when glossary and glossaryIds are both set', async () => {
        await expect(
            makeDeeplClient().translateText('abc', 'en', 'de', {
                glossary: 'g-1',
                glossaryIds: ['g-2'],
            }),
        ).rejects.toThrow(deepl.ArgumentError);
    });

    it('throws ArgumentError when more than 5 glossaryIds are set', async () => {
        await expect(
            makeDeeplClient().translateText('abc', 'en', 'de', {
                glossaryIds: ['1', '2', '3', '4', '5', '6'],
            }),
        ).rejects.toThrow(deepl.ArgumentError);
    });

    it.each([
        ['glossary', { glossary: null }],
        ['glossaryIds', { glossaryIds: null }],
        ['styleRule', { styleRule: null }],
        ['styleProfile', { styleProfile: null }],
        ['translationMemory', { translationMemory: null }],
    ])('treats a null %s as unset', async (_, options) => {
        // nock matches the exact body, so any resource ID field would fail the match.
        expectTranslateBody(baseBody);

        await makeDeeplClient().translateText(
            'abc',
            null,
            'de',
            options as unknown as deepl.TranslateTextOptions,
        );
    });

    it('throws ArgumentError for a null glossaryIds element', async () => {
        await expect(
            makeDeeplClient().translateText('abc', null, 'de', {
                glossaryIds: ['g-1', null],
            } as unknown as deepl.TranslateTextOptions),
        ).rejects.toThrow(deepl.ArgumentError);
    });

    it.each([
        ['glossary', { glossary: 'g-1' }, { glossary_id: 'g-1' }],
        ['glossaryIds', { glossaryIds: ['g-1'] }, { glossary_ids: ['g-1'] }],
    ])('sends %s without a source language', async (_, options, glossaryParam) => {
        // nock matches the exact body, so a source_lang field would fail the match.
        expectTranslateBody({ ...baseBody, ...glossaryParam });

        await makeDeeplClient().translateText('abc', null, 'de', options);
    });

    it('throws ArgumentError when translationMemoryThreshold is set without a translation memory', async () => {
        await expect(
            makeDeeplClient().translateText('abc', null, 'de', {
                translationMemoryThreshold: 80,
            }),
        ).rejects.toThrow(deepl.ArgumentError);
    });

    it.each([[-1], [101]])(
        'throws ArgumentError when translationMemoryThreshold is %i',
        async (translationMemoryThreshold) => {
            await expect(
                makeDeeplClient().translateText('abc', null, 'de', {
                    translationMemory: 'tm-1',
                    translationMemoryThreshold,
                }),
            ).rejects.toThrow(deepl.ArgumentError);
        },
    );

    it('sends every customizations field, with references as IDs and as objects', async () => {
        expectTranslateBody({
            ...baseBody,
            customizations: {
                glossary_ids: ['g-1', 'g-2', 'g-3'],
                style_rule_id: 'style-1',
                custom_instructions: ['Be brief'],
                translation_memories: [{ id: 'tm-1', threshold: 80 }, { id: 'tm-2' }],
                example_document_ids: ['ex-1'],
                on_no_match: 'skip',
            },
        });

        await makeDeeplClient().translateText('abc', null, 'de', {
            customizations: {
                glossaryIds: [
                    'g-1',
                    <deepl.GlossaryInfo>{ glossaryId: 'g-2' },
                    <deepl.MultilingualGlossaryInfo>{ glossaryId: 'g-3' },
                ],
                styleRule: <deepl.StyleRuleInfo>{ styleId: 'style-1' },
                customInstructions: ['Be brief'],
                translationMemories: [
                    { translationMemory: 'tm-1', threshold: 80 },
                    {
                        translationMemory: <deepl.TranslationMemoryInfo>{
                            translationMemoryId: 'tm-2',
                        },
                    },
                ],
                exampleDocumentIds: ['ex-1'],
                onNoMatch: 'skip',
            },
        });
    });

    it('sends an ExampleDocumentInfo in exampleDocumentIds as its ID', async () => {
        expectTranslateBody({
            ...baseBody,
            customizations: { example_document_ids: ['ex-1'] },
        });

        await makeDeeplClient().translateText('abc', null, 'de', {
            customizations: {
                exampleDocumentIds: [
                    {
                        exampleDocumentId: 'ex-1',
                        name: 'Newsletter',
                        sourceLanguage: 'de',
                        creationTime: new Date('2026-11-19T09:38:46.107Z'),
                    },
                ],
            },
        });
    });

    it('sends only the set customizations fields, and an empty customizations as {}', async () => {
        expectTranslateBody({ ...baseBody, customizations: { custom_instructions: ['Be brief'] } });
        expectTranslateBody({ ...baseBody, customizations: {} });
        const client = makeDeeplClient();

        await client.translateText('abc', null, 'de', {
            customizations: { customInstructions: ['Be brief'] },
        });
        await client.translateText('abc', null, 'de', { customizations: {} });
    });

    it.each([
        ['glossary', { glossary: 'g-1' }],
        ['glossaryIds', { glossaryIds: ['g-1'] }],
        ['styleRule', { styleRule: 'style-1' }],
        ['styleProfile', { styleProfile: 'sp-1' }],
        ['translationMemory', { translationMemory: 'tm-1' }],
        ['translationMemoryThreshold', { translationMemoryThreshold: 80 }],
        ['customInstructions', { customInstructions: ['Be brief'] }],
    ])(
        'throws CustomizationsConflictError for customizations with %s, before any request',
        async (name, options) => {
            const scope = nock(serverUrl).post('/v2/translate').reply(200, translation);

            const call = makeDeeplClient().translateText('abc', null, 'de', {
                ...options,
                customizations: {},
            });

            await expect(call).rejects.toThrow(deepl.CustomizationsConflictError);
            await expect(call).rejects.toThrow(deepl.ArgumentError);
            await expect(call).rejects.toThrow(
                new Error(`Specify either ${name} or customizations, not both.`),
            );
            expect(scope.isDone()).toBe(false);
            nock.cleanAll();
        },
    );

    it('parses the customizations of each translation', async () => {
        expectTranslateBody(
            { ...baseBody, text: ['a', 'b'] },
            {
                translations: [
                    {
                        detected_source_language: 'EN',
                        text: 'A',
                        billed_characters: 1,
                        customizations: {
                            glossary_ids: ['g-1'],
                            skipped_translation_memories: [
                                { translation_memory_id: 'tm-1', reason: 'not_found' },
                            ],
                            translation_memory_search_capped: true,
                        },
                    },
                    {
                        detected_source_language: 'EN',
                        text: 'B',
                        billed_characters: 1,
                        customizations: { glossary_ids: [] },
                    },
                ],
            },
        );

        const results = await makeDeeplClient().translateText(['a', 'b'], null, 'de');

        expect(results[0].customizations).toEqual({
            glossaryIds: ['g-1'],
            skippedTranslationMemories: [{ translationMemoryId: 'tm-1', reason: 'not_found' }],
            translationMemorySearchCapped: true,
        });
        expect(results[1].customizations?.glossaryIds).toEqual([]);
    });

    it('parses missing customizations fields as undefined', async () => {
        expectTranslateBody(
            { ...baseBody, text: ['a', 'b', 'c'] },
            {
                translations: [
                    { detected_source_language: 'EN', text: 'A', billed_characters: 1 },
                    {
                        detected_source_language: 'EN',
                        text: 'B',
                        billed_characters: 2,
                        customizations: {},
                    },
                    {
                        detected_source_language: 'FR',
                        text: 'C',
                        billed_characters: 3,
                        customizations: { skipped_translation_memories: [{}] },
                    },
                ],
            },
        );

        const results = await makeDeeplClient().translateText(['a', 'b', 'c'], null, 'de');

        expect(
            results.map(({ text, detectedSourceLang, billedCharacters }) => ({
                text,
                detectedSourceLang,
                billedCharacters,
            })),
        ).toEqual([
            { text: 'A', detectedSourceLang: 'en', billedCharacters: 1 },
            { text: 'B', detectedSourceLang: 'en', billedCharacters: 2 },
            { text: 'C', detectedSourceLang: 'fr', billedCharacters: 3 },
        ]);
        expect(results[0].customizations).toBeUndefined();
        expect(results[1].customizations?.glossaryIds).toBeUndefined();
        expect(results[1].customizations?.skippedTranslationMemories).toBeUndefined();
        expect(results[1].customizations?.translationMemorySearchCapped).toBeUndefined();
        const skipped = results[2].customizations?.skippedTranslationMemories;
        expect(skipped).toHaveLength(1);
        expect(skipped?.[0].translationMemoryId).toBeUndefined();
        expect(skipped?.[0].reason).toBeUndefined();
    });

    it('sends showTranslationMemoryMatches as true or false only when set', async () => {
        const body = { ...baseBody, translation_memory_id: 'tm-1' };
        expectTranslateBody({ ...body, show_translation_memory_matches: true });
        expectTranslateBody({ ...body, show_translation_memory_matches: false });
        expectTranslateBody(body);
        const client = makeDeeplClient();

        await client.translateText('abc', null, 'de', {
            translationMemory: 'tm-1',
            showTranslationMemoryMatches: true,
        });
        await client.translateText('abc', null, 'de', {
            translationMemory: 'tm-1',
            showTranslationMemoryMatches: false,
        });
        await client.translateText('abc', null, 'de', { translationMemory: 'tm-1' });
    });

    it('sends showTranslationMemoryMatches together with customizations or styleProfile', async () => {
        expectTranslateBody({
            ...baseBody,
            customizations: { translation_memories: [{ id: 'tm-1' }] },
            show_translation_memory_matches: true,
        });
        expectTranslateBody({
            ...baseBody,
            style_profile_id: 'sp-1',
            show_translation_memory_matches: true,
        });
        const client = makeDeeplClient();

        await client.translateText('abc', null, 'de', {
            customizations: { translationMemories: [{ translationMemory: 'tm-1' }] },
            showTranslationMemoryMatches: true,
        });
        await client.translateText('abc', null, 'de', {
            styleProfile: 'sp-1',
            showTranslationMemoryMatches: true,
        });
    });

    it('parses the translation memory matches of each translation', async () => {
        const result = (text: string, customizations?: object) => ({
            detected_source_language: 'EN',
            text,
            billed_characters: 1,
            customizations,
        });
        expectTranslateBody(
            { ...baseBody, text: ['a', 'b', 'c', 'd'] },
            {
                translations: [
                    result('A', {
                        translation_memory_matches: [
                            {
                                translation_memory_id: 'tm-1',
                                segment_id: 'seg-1',
                                match_score: 87.5,
                                text_ranges: [
                                    { start: 0, end: 5 },
                                    { start: 7, end: 12 },
                                ],
                            },
                        ],
                    }),
                    result('B', {
                        translation_memory_matches: [
                            {
                                translation_memory_id: 'tm-1',
                                segment_id: 'seg-2',
                                match_score: 100,
                            },
                        ],
                    }),
                    result('C', { translation_memory_matches: [] }),
                    result('D', { translation_memory_search_capped: false }),
                ],
            },
        );

        const results = await makeDeeplClient().translateText(['a', 'b', 'c', 'd'], null, 'de');

        expect(results[0].customizations?.translationMemoryMatches).toEqual([
            {
                translationMemoryId: 'tm-1',
                segmentId: 'seg-1',
                matchScore: 87.5,
                textRanges: [
                    { start: 0, end: 5 },
                    { start: 7, end: 12 },
                ],
            },
        ]);
        const [match] = results[1].customizations?.translationMemoryMatches ?? [];
        expect(match.segmentId).toBe('seg-2');
        expect(match.textRanges).toBeUndefined();
        expect(results[2].customizations?.translationMemoryMatches).toEqual([]);
        expect(results[3].customizations?.translationMemoryMatches).toBeUndefined();
    });

    it('parses a translation memory match with every field missing', async () => {
        expectTranslateBody(baseBody, {
            translations: [
                {
                    detected_source_language: 'EN',
                    text: 'A',
                    billed_characters: 1,
                    customizations: { translation_memory_matches: [{}] },
                },
            ],
        });

        const result = await makeDeeplClient().translateText('abc', null, 'de');

        expect(result.text).toBe('A');
        expect(result.customizations?.translationMemoryMatches).toEqual([
            {
                translationMemoryId: undefined,
                segmentId: undefined,
                matchScore: undefined,
                textRanges: undefined,
            },
        ]);
    });

    it('throws DeepLError when the response is not valid JSON', async () => {
        nock(serverUrl).post('/v2/translate').reply(200, 'not json');

        await expect(makeDeeplClient().translateText('abc', null, 'de')).rejects.toThrow(
            /Error parsing response JSON/,
        );
    });
});
