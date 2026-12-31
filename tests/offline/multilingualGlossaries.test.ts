// Copyright 2025 DeepL SE (https://www.deepl.com)
// Use of this source code is governed by an MIT
// license that can be found in the LICENSE file.

import * as deepl from 'deepl-node';

import nock from 'nock';

import { makeDeeplClient, serverUrl } from './client';

const glossaryReply = {
    glossary_id: 'g-1',
    name: 'my glossary',
    creation_time: '2021-08-03T14:16:18.329Z',
    dictionaries: [
        { source_lang: 'en', target_lang: 'de', entry_count: 2 },
        { source_lang: 'en', target_lang: 'fr', entry_count: 1 },
    ],
};

const parsedDictionaries = [
    { sourceLangCode: 'en', targetLangCode: 'de', entryCount: 2 },
    { sourceLangCode: 'en', targetLangCode: 'fr', entryCount: 1 },
];

const entries = new deepl.GlossaryEntries({ entries: { a: 'b' } });

describe('DeepLClient.createMultilingualGlossary', () => {
    it('sends the name and every dictionary with TSV entries as JSON', async () => {
        nock(serverUrl, { reqheaders: { 'content-type': /application\/json/ } })
            .post('/v3/glossaries', {
                name: 'my glossary',
                dictionaries: [
                    {
                        source_lang: 'en',
                        target_lang: 'de',
                        entries: 'Apple\tApfel\nBanana\tBanane',
                        entries_format: 'tsv',
                    },
                    {
                        source_lang: 'en',
                        target_lang: 'fr',
                        entries: 'Apple\tPomme',
                        entries_format: 'tsv',
                    },
                ],
            })
            .reply(201, { dictionaries: [] });

        await makeDeeplClient().createMultilingualGlossary('my glossary', [
            {
                sourceLangCode: 'en',
                targetLangCode: 'de',
                entries: new deepl.GlossaryEntries({
                    entries: { Apple: 'Apfel', Banana: 'Banane' },
                }),
            },
            {
                sourceLangCode: 'en',
                targetLangCode: 'fr',
                entries: new deepl.GlossaryEntries({ entries: { Apple: 'Pomme' } }),
            },
        ]);
    });
});

describe('GlossaryEntries terms in multilingual glossary requests', () => {
    it('sends terms trimmed of surrounding whitespace', async () => {
        nock(serverUrl)
            .post('/v3/glossaries', {
                name: 'n',
                dictionaries: [
                    {
                        source_lang: 'en',
                        target_lang: 'de',
                        entries: 'Apple\tApfel',
                        entries_format: 'tsv',
                    },
                ],
            })
            .reply(201, { dictionaries: [] });

        await makeDeeplClient().createMultilingualGlossary('n', [
            {
                sourceLangCode: 'en',
                targetLangCode: 'de',
                entries: new deepl.GlossaryEntries({ entries: { ' Apple ': '\tApfel ' } }),
            },
        ]);
    });

    it('throws ArgumentError before any request for a whitespace-only term', async () => {
        // No request is declared: nock rejects any request with a different error.
        await expect(
            makeDeeplClient().replaceMultilingualGlossaryDictionary('g-1', {
                sourceLangCode: 'en',
                targetLangCode: 'de',
                entries: new deepl.GlossaryEntries({ entries: { Apple: '   ' } }),
            }),
        ).rejects.toBeInstanceOf(deepl.ArgumentError);
    });
});

describe('DeepLClient.updateMultilingualGlossaryDictionary', () => {
    it('sends the dictionary as JSON with PATCH', async () => {
        nock(serverUrl, { reqheaders: { 'content-type': /application\/json/ } })
            .patch('/v3/glossaries/g-1', {
                dictionaries: [
                    {
                        source_lang: 'en',
                        target_lang: 'de',
                        entries: 'Apple\tApfel',
                        entries_format: 'tsv',
                    },
                ],
            })
            .reply(200, { dictionaries: [] });

        await makeDeeplClient().updateMultilingualGlossaryDictionary('g-1', {
            sourceLangCode: 'en',
            targetLangCode: 'de',
            entries: new deepl.GlossaryEntries({ entries: { Apple: 'Apfel' } }),
        });
    });
});

describe('DeepLClient.replaceMultilingualGlossaryDictionary', () => {
    it('sends the dictionary with PUT and parses the dictionary info', async () => {
        nock(serverUrl)
            .put('/v3/glossaries/g-1/dictionaries', {
                source_lang: 'en',
                target_lang: 'de',
                entries: 'Apple\tApfel',
                entries_format: 'tsv',
            })
            .reply(200, { source_lang: 'en', target_lang: 'de', entry_count: 1 });

        const dictionary = await makeDeeplClient().replaceMultilingualGlossaryDictionary('g-1', {
            sourceLangCode: 'en',
            targetLangCode: 'de',
            entries: new deepl.GlossaryEntries({ entries: { Apple: 'Apfel' } }),
        });

        expect(dictionary).toEqual({ sourceLangCode: 'en', targetLangCode: 'de', entryCount: 1 });
    });
});

describe('DeepLClient.createMultilingualGlossaryFromCsv', () => {
    it('sends the CSV content with entries_format csv as JSON', async () => {
        const csv = 'sourceEntry1,targetEntry1\n"source""Entry","target,Entry"';
        nock(serverUrl, { reqheaders: { 'content-type': /application\/json/ } })
            .post('/v3/glossaries', {
                name: 'my glossary',
                dictionaries: [
                    {
                        source_lang: 'en',
                        target_lang: 'de',
                        entries: csv,
                        entries_format: 'csv',
                    },
                ],
            })
            .reply(201, { dictionaries: [] });

        await makeDeeplClient().createMultilingualGlossaryFromCsv('my glossary', 'en', 'de', csv);
    });
});

describe('DeepLClient.getMultilingualGlossary', () => {
    it('requests the glossary by ID and parses its dictionaries', async () => {
        nock(serverUrl, { reqheaders: { authorization: 'DeepL-Auth-Key k' } })
            .get('/v3/glossaries/g-1')
            .reply(200, glossaryReply);

        const glossary = await makeDeeplClient().getMultilingualGlossary('g-1');

        expect(glossary).toEqual({
            glossaryId: 'g-1',
            name: 'my glossary',
            creationTime: new Date('2021-08-03T14:16:18.329Z'),
            dictionaries: parsedDictionaries,
        });
    });

    it('throws NotFoundError when the glossary does not exist', async () => {
        nock(serverUrl).get('/v3/glossaries/g-1').reply(404, { message: 'not found' });

        const error = await makeDeeplClient()
            .getMultilingualGlossary('g-1')
            .catch((e) => e);
        expect(error.constructor).toBe(deepl.NotFoundError);
    });

    it('throws ArgumentError when the glossary ID is empty', async () => {
        await expect(makeDeeplClient().getMultilingualGlossary('')).rejects.toThrow(
            deepl.ArgumentError,
        );
    });
});

describe('DeepLClient.listMultilingualGlossaries', () => {
    it('parses every glossary of the response', async () => {
        nock(serverUrl)
            .get('/v3/glossaries')
            .reply(200, {
                glossaries: [
                    glossaryReply,
                    { ...glossaryReply, glossary_id: 'g-2', dictionaries: [] },
                ],
            });

        const glossaries = await makeDeeplClient().listMultilingualGlossaries();

        expect(glossaries).toHaveLength(2);
        expect(glossaries[0].dictionaries).toEqual(parsedDictionaries);
        expect(glossaries[1].dictionaries).toEqual([]);
    });
});

describe('DeepLClient.getMultilingualGlossaryDictionaryEntries', () => {
    it.each([
        ['a glossary ID', 'g-1'],
        ['a MultilingualGlossaryInfo', <deepl.MultilingualGlossaryInfo>{ glossaryId: 'g-1' }],
    ])('sends the language pair as query for %s and parses the entries', async (_, glossary) => {
        nock(serverUrl)
            .get('/v3/glossaries/g-1/entries')
            .query({ source_lang: 'en', target_lang: 'de' })
            .reply(200, {
                dictionaries: [
                    {
                        source_lang: 'en',
                        target_lang: 'de',
                        entries: 'Apple\tApfel\nBanana\tBanane',
                        entries_format: 'tsv',
                    },
                ],
            });

        const dictionary = await makeDeeplClient().getMultilingualGlossaryDictionaryEntries(
            glossary,
            'en',
            'de',
        );

        expect(dictionary.entries.entries()).toEqual({ Apple: 'Apfel', Banana: 'Banane' });
    });

    it('parses source terms that are also names of Object.prototype members', async () => {
        nock(serverUrl)
            .get('/v3/glossaries/g-1/entries')
            .query(true)
            .reply(200, {
                dictionaries: [
                    {
                        source_lang: 'en',
                        target_lang: 'de',
                        entries: 'constructor\tKonstruktor\ntoString\ttoString',
                        entries_format: 'tsv',
                    },
                ],
            });

        const dictionary = await makeDeeplClient().getMultilingualGlossaryDictionaryEntries(
            'g-1',
            'en',
            'de',
        );

        expect(dictionary.entries.toTsv()).toBe('constructor\tKonstruktor\ntoString\ttoString');
    });

    it('throws NotFoundError when the response has no dictionary', async () => {
        nock(serverUrl)
            .get('/v3/glossaries/g-1/entries')
            .query(true)
            .reply(200, { dictionaries: [] });

        const error = await makeDeeplClient()
            .getMultilingualGlossaryDictionaryEntries('g-1', 'en', 'de')
            .catch((e) => e);
        expect(error.constructor).toBe(deepl.NotFoundError);
    });

    it.each([
        ['glossary', ['', 'en', 'de']],
        ['sourceLanguageCode', ['g-1', '', 'de']],
        ['targetLanguageCode', ['g-1', 'en', '']],
    ])('throws ArgumentError when %s is empty', async (_, [glossary, source, target]) => {
        await expect(
            makeDeeplClient().getMultilingualGlossaryDictionaryEntries(glossary, source, target),
        ).rejects.toThrow(deepl.ArgumentError);
    });
});

describe('DeepLClient.deleteMultilingualGlossary', () => {
    it.each([
        ['a glossary ID', 'g-1'],
        ['a MultilingualGlossaryInfo', <deepl.MultilingualGlossaryInfo>{ glossaryId: 'g-1' }],
    ])('sends DELETE for %s', async (_, glossary) => {
        nock(serverUrl).delete('/v3/glossaries/g-1').reply(204);

        await makeDeeplClient().deleteMultilingualGlossary(glossary);
    });

    it.each([
        ['an empty glossary ID', ''],
        ['a MultilingualGlossaryInfo without ID', <deepl.MultilingualGlossaryInfo>{}],
        ['null', null as unknown as string],
    ])('throws ArgumentError for %s', async (_, glossary) => {
        await expect(makeDeeplClient().deleteMultilingualGlossary(glossary)).rejects.toThrow(
            deepl.ArgumentError,
        );
    });
});

describe('DeepLClient.deleteMultilingualGlossaryDictionary', () => {
    it('sends DELETE with the language pair as query', async () => {
        nock(serverUrl)
            .delete('/v3/glossaries/g-1/dictionaries')
            .query({ source_lang: 'en', target_lang: 'de' })
            .reply(204);

        await makeDeeplClient().deleteMultilingualGlossaryDictionary('g-1', 'en', 'de');
    });

    it.each([
        ['glossary', ['', 'en', 'de']],
        ['sourceLanguageCode', ['g-1', '', 'de']],
        ['targetLanguageCode', ['g-1', 'en', '']],
    ])('throws ArgumentError when %s is empty', async (_, [glossary, source, target]) => {
        await expect(
            makeDeeplClient().deleteMultilingualGlossaryDictionary(glossary, source, target),
        ).rejects.toThrow(deepl.ArgumentError);
    });
});

describe('DeepLClient glossary methods that validate their arguments', () => {
    const dictionary = { sourceLangCode: 'en', targetLangCode: 'de', entries };
    const client = () => makeDeeplClient();

    it.each([
        ['createMultilingualGlossary', () => client().createMultilingualGlossary('', [dictionary])],
        [
            'createMultilingualGlossaryFromCsv',
            () => client().createMultilingualGlossaryFromCsv('n', 'en', 'de', ''),
        ],
        [
            'updateMultilingualGlossaryName',
            () => client().updateMultilingualGlossaryName('g-1', ''),
        ],
        [
            'updateMultilingualGlossaryDictionary',
            () => client().updateMultilingualGlossaryDictionary('', dictionary),
        ],
        [
            'updateMultilingualGlossaryDictionaryFromCsv',
            () => client().updateMultilingualGlossaryDictionaryFromCsv('g-1', 'en', '', 'a,b'),
        ],
        [
            'replaceMultilingualGlossaryDictionary',
            () => client().replaceMultilingualGlossaryDictionary('', dictionary),
        ],
        [
            'replaceMultilingualGlossaryDictionaryFromCsv',
            () => client().replaceMultilingualGlossaryDictionaryFromCsv('g-1', 'en', 'de', ''),
        ],
    ])('%s throws ArgumentError for an empty argument', async (_, call) => {
        await expect(call()).rejects.toThrow(deepl.ArgumentError);
    });
});

describe('DeepLClient multilingual glossary FromCsv methods', () => {
    const csv = 'a,b';
    const csvDictionary = {
        dictionaries: [
            {
                source_lang: 'en',
                target_lang: 'de',
                entries: csv,
                entries_format: 'csv',
            },
        ],
    };

    it('createMultilingualGlossaryFromCsv sends the CSV dictionary and extra parameters', async () => {
        nock(serverUrl, { reqheaders: { 'content-type': /application\/json/ } })
            .post('/v3/glossaries', { name: 'n', ...csvDictionary, name_extra: 'x' })
            .reply(201, glossaryReply);

        const glossary = await makeDeeplClient().createMultilingualGlossaryFromCsv(
            'n',
            'en',
            'de',
            csv,
            { extraBodyParameters: { name_extra: 'x' } },
        );

        expect(glossary.glossaryId).toBe('g-1');
    });

    it('updateMultilingualGlossaryDictionaryFromCsv sends the CSV dictionary with PATCH', async () => {
        nock(serverUrl, { reqheaders: { 'content-type': /application\/json/ } })
            .patch('/v3/glossaries/g-1', { ...csvDictionary, extra: 'x' })
            .reply(200, glossaryReply);

        await makeDeeplClient().updateMultilingualGlossaryDictionaryFromCsv(
            'g-1',
            'en',
            'de',
            csv,
            {
                extraBodyParameters: { extra: 'x' },
            },
        );
    });

    it('replaceMultilingualGlossaryDictionaryFromCsv sends a JSON body with extra parameters', async () => {
        nock(serverUrl, { reqheaders: { 'content-type': /application\/json/ } })
            .put('/v3/glossaries/g-1/dictionaries', {
                source_lang: 'en',
                target_lang: 'de',
                entries: csv,
                entries_format: 'csv',
                extra: 'x',
            })
            .reply(200, { source_lang: 'en', target_lang: 'de', entry_count: 1 });

        const dictionary = await makeDeeplClient().replaceMultilingualGlossaryDictionaryFromCsv(
            'g-1',
            'en',
            'de',
            csv,
            { extraBodyParameters: { extra: 'x' } },
        );

        expect(dictionary).toEqual({ sourceLangCode: 'en', targetLangCode: 'de', entryCount: 1 });
    });
});

describe('DeepLClient.replaceMultilingualGlossaryDictionary encoding', () => {
    it('sends a JSON body with extra parameters applied last', async () => {
        nock(serverUrl, { reqheaders: { 'content-type': /application\/json/ } })
            .put('/v3/glossaries/g-1/dictionaries', {
                source_lang: 'en',
                target_lang: 'fr',
                entries: 'Apple\tApfel',
                entries_format: 'tsv',
            })
            .reply(200, { source_lang: 'en', target_lang: 'fr', entry_count: 1 });

        await makeDeeplClient().replaceMultilingualGlossaryDictionary(
            'g-1',
            {
                sourceLangCode: 'en',
                targetLangCode: 'de',
                entries: new deepl.GlossaryEntries({ entries: { Apple: 'Apfel' } }),
            },
            { extraBodyParameters: { target_lang: 'fr' } },
        );
    });
});

describe('DeepLClient.createMultilingualGlossary extra parameters', () => {
    it('adds extra parameters last', async () => {
        nock(serverUrl)
            .post('/v3/glossaries', {
                name: 'replaced',
                dictionaries: [
                    {
                        source_lang: 'en',
                        target_lang: 'de',
                        entries: 'a\tb',
                        entries_format: 'tsv',
                    },
                ],
            })
            .reply(201, glossaryReply);

        await makeDeeplClient().createMultilingualGlossary(
            'n',
            [{ sourceLangCode: 'en', targetLangCode: 'de', entries }],
            { extraBodyParameters: { name: 'replaced' } },
        );
    });
});

describe('DeepLClient.updateMultilingualGlossary', () => {
    it('sends the name and dictionaries as JSON and parses the glossary', async () => {
        nock(serverUrl, { reqheaders: { 'content-type': /application\/json/ } })
            .patch('/v3/glossaries/g-1', {
                name: 'new name',
                dictionaries: [
                    {
                        source_lang: 'en',
                        target_lang: 'de',
                        entries: 'a\tb',
                        entries_format: 'tsv',
                    },
                ],
                extra: 'x',
            })
            .reply(200, glossaryReply);

        const glossary = await makeDeeplClient().updateMultilingualGlossary(
            <deepl.MultilingualGlossaryInfo>{ glossaryId: 'g-1' },
            {
                name: 'new name',
                dictionaries: [{ sourceLangCode: 'en', targetLangCode: 'de', entries }],
                extraBodyParameters: { extra: 'x' },
            },
        );

        expect(glossary.dictionaries).toEqual(parsedDictionaries);
    });

    it('sends an empty JSON object without options', async () => {
        nock(serverUrl).patch('/v3/glossaries/g-1', {}).reply(200, glossaryReply);

        await makeDeeplClient().updateMultilingualGlossary('g-1');
    });

    it('throws ArgumentError when the glossary ID is empty', async () => {
        await expect(makeDeeplClient().updateMultilingualGlossary('')).rejects.toThrow(
            deepl.ArgumentError,
        );
    });
});

describe('DeepLClient multilingual glossary convenience updates', () => {
    it('updateMultilingualGlossaryName sends JSON with extra parameters', async () => {
        nock(serverUrl, { reqheaders: { 'content-type': /application\/json/ } })
            .patch('/v3/glossaries/g-1', { name: 'n', extra: 'x' })
            .reply(200, glossaryReply);

        await makeDeeplClient().updateMultilingualGlossaryName('g-1', 'n', {
            extraBodyParameters: { extra: 'x' },
        });
    });

    it('updateMultilingualGlossaryDictionary sends JSON with extra parameters', async () => {
        nock(serverUrl, { reqheaders: { 'content-type': /application\/json/ } })
            .patch('/v3/glossaries/g-1', {
                dictionaries: [
                    {
                        source_lang: 'en',
                        target_lang: 'de',
                        entries: 'a\tb',
                        entries_format: 'tsv',
                    },
                ],
                extra: 'x',
            })
            .reply(200, glossaryReply);

        await makeDeeplClient().updateMultilingualGlossaryDictionary(
            'g-1',
            { sourceLangCode: 'en', targetLangCode: 'de', entries },
            { extraBodyParameters: { extra: 'x' } },
        );
    });
});

describe('DeepLClient.getMultilingualGlossary with a MultilingualGlossaryInfo', () => {
    it('requests the glossary by the ID of the object', async () => {
        nock(serverUrl).get('/v3/glossaries/g-1').reply(200, glossaryReply);

        const glossary = await makeDeeplClient().getMultilingualGlossary(<
            deepl.MultilingualGlossaryInfo
        >{ glossaryId: 'g-1' });

        expect(glossary.glossaryId).toBe('g-1');
    });
});

describe('DeepLClient multilingual glossary 404 on collection endpoints', () => {
    const dictionary = { sourceLangCode: 'en', targetLangCode: 'de', entries };

    it.each<[string, () => nock.Interceptor, (c: deepl.DeepLClient) => Promise<unknown>]>([
        [
            'createMultilingualGlossary',
            () => nock(serverUrl).post('/v3/glossaries'),
            (c) => c.createMultilingualGlossary('n', [dictionary]),
        ],
        [
            'createMultilingualGlossaryFromCsv',
            () => nock(serverUrl).post('/v3/glossaries'),
            (c) => c.createMultilingualGlossaryFromCsv('n', 'en', 'de', 'a,b'),
        ],
        [
            'listMultilingualGlossaries',
            () => nock(serverUrl).get('/v3/glossaries'),
            (c) => c.listMultilingualGlossaries(),
        ],
    ])('%s throws NotFoundError', async (_, interceptor, call) => {
        interceptor().reply(404, { message: 'not found' });

        const error = (await call(makeDeeplClient()).catch((e) => e)) as Error;
        expect(error.constructor).toBe(deepl.NotFoundError);
    });
});

describe('DeepLClient multilingual glossary URL encoding', () => {
    const id = 'g/1?x';
    const path = '/v3/glossaries/g%2F1%3Fx';
    const dictionary = { sourceLangCode: 'en', targetLangCode: 'de', entries };

    it.each<[string, () => nock.Interceptor, (c: deepl.DeepLClient) => Promise<unknown>]>([
        ['get', () => nock(serverUrl).get(path), (c) => c.getMultilingualGlossary(id)],
        [
            'getDictionaryEntries',
            () => nock(serverUrl).get(`${path}/entries`).query(true),
            (c) => c.getMultilingualGlossaryDictionaryEntries(id, 'en', 'de'),
        ],
        ['delete', () => nock(serverUrl).delete(path), (c) => c.deleteMultilingualGlossary(id)],
        [
            'deleteDictionary',
            () => nock(serverUrl).delete(`${path}/dictionaries`).query(true),
            (c) => c.deleteMultilingualGlossaryDictionary(id, 'en', 'de'),
        ],
        [
            'replaceDictionary',
            () => nock(serverUrl).put(`${path}/dictionaries`),
            (c) => c.replaceMultilingualGlossaryDictionary(id, dictionary),
        ],
        [
            'replaceDictionaryFromCsv',
            () => nock(serverUrl).put(`${path}/dictionaries`),
            (c) => c.replaceMultilingualGlossaryDictionaryFromCsv(id, 'en', 'de', 'a,b'),
        ],
        ['update', () => nock(serverUrl).patch(path), (c) => c.updateMultilingualGlossary(id)],
        [
            'updateName',
            () => nock(serverUrl).patch(path),
            (c) => c.updateMultilingualGlossaryName(id, 'n'),
        ],
        [
            'updateDictionary',
            () => nock(serverUrl).patch(path),
            (c) => c.updateMultilingualGlossaryDictionary(id, dictionary),
        ],
        [
            'updateDictionaryFromCsv',
            () => nock(serverUrl).patch(path),
            (c) => c.updateMultilingualGlossaryDictionaryFromCsv(id, 'en', 'de', 'a,b'),
        ],
    ])('%s encodes the glossary ID in the path', async (_, interceptor, call) => {
        const scope = interceptor().reply(404, { message: 'not found' });

        await expect(call(makeDeeplClient())).rejects.toThrow(deepl.NotFoundError);
        expect(scope.isDone()).toBe(true);
    });

    it('deleteMultilingualGlossaryDictionary encodes the language codes in the query', async () => {
        nock(serverUrl)
            .delete('/v3/glossaries/g-1/dictionaries')
            .query({ source_lang: 'en', target_lang: 'de&x=1' })
            .reply(204);

        await makeDeeplClient().deleteMultilingualGlossaryDictionary('g-1', 'en', 'de&x=1');
    });

    it('deleteMultilingualGlossaryDictionary encodes a space in the query as %20', async () => {
        nock(serverUrl)
            .delete(
                (uri) => uri === '/v3/glossaries/g-1/dictionaries?source_lang=e%20n&target_lang=de',
            )
            .reply(204);

        await makeDeeplClient().deleteMultilingualGlossaryDictionary('g-1', 'e n', 'de');
    });
});

describe('multilingual glossary argument checks', () => {
    const dict = { sourceLangCode: 'en', targetLangCode: 'de', entries };
    const emptyDict = { ...dict, entries: new deepl.GlossaryEntries() };
    const noId = <deepl.MultilingualGlossaryInfo>{};

    // No nock interceptor: a request would fail with a different error.
    it.each([
        [
            'getMultilingualGlossaryDictionaryEntries',
            (c: deepl.DeepLClient) => c.getMultilingualGlossaryDictionaryEntries(noId, 'en', 'de'),
        ],
        [
            'deleteMultilingualGlossaryDictionary',
            (c: deepl.DeepLClient) => c.deleteMultilingualGlossaryDictionary(noId, 'en', 'de'),
        ],
        [
            'replaceMultilingualGlossaryDictionary',
            (c: deepl.DeepLClient) => c.replaceMultilingualGlossaryDictionary(noId, dict),
        ],
        [
            'replaceMultilingualGlossaryDictionaryFromCsv',
            (c: deepl.DeepLClient) =>
                c.replaceMultilingualGlossaryDictionaryFromCsv(noId, 'en', 'de', 'a,b'),
        ],
        [
            'updateMultilingualGlossaryDictionary',
            (c: deepl.DeepLClient) => c.updateMultilingualGlossaryDictionary(noId, dict),
        ],
        [
            'updateMultilingualGlossaryDictionaryFromCsv',
            (c: deepl.DeepLClient) =>
                c.updateMultilingualGlossaryDictionaryFromCsv(noId, 'en', 'de', 'a,b'),
        ],
        [
            'updateMultilingualGlossaryName',
            (c: deepl.DeepLClient) => c.updateMultilingualGlossaryName(noId, 'n'),
        ],
        [
            'updateMultilingualGlossaryName with an empty ID',
            (c: deepl.DeepLClient) => c.updateMultilingualGlossaryName('', 'n'),
        ],
    ])('%s throws ArgumentError for a glossary without ID', async (_, call) => {
        await expect(call(makeDeeplClient())).rejects.toBeInstanceOf(deepl.ArgumentError);
    });

    it.each([
        [
            'createMultilingualGlossary without dictionaries',
            (c: deepl.DeepLClient) => c.createMultilingualGlossary('n', []),
        ],
        [
            'createMultilingualGlossary with an empty dictionary',
            (c: deepl.DeepLClient) => c.createMultilingualGlossary('n', [dict, emptyDict]),
        ],
        [
            'replaceMultilingualGlossaryDictionary with an empty dictionary',
            (c: deepl.DeepLClient) => c.replaceMultilingualGlossaryDictionary('g-1', emptyDict),
        ],
        [
            'updateMultilingualGlossaryDictionary with an empty dictionary',
            (c: deepl.DeepLClient) => c.updateMultilingualGlossaryDictionary('g-1', emptyDict),
        ],
    ])('%s throws ArgumentError', async (_, call) => {
        await expect(call(makeDeeplClient())).rejects.toBeInstanceOf(deepl.ArgumentError);
    });

    it.each([
        [
            'createMultilingualGlossary',
            (c: deepl.DeepLClient, d: deepl.MultilingualGlossaryDictionaryEntries) =>
                c.createMultilingualGlossary('n', [d]),
        ],
        [
            'updateMultilingualGlossary',
            (c: deepl.DeepLClient, d: deepl.MultilingualGlossaryDictionaryEntries) =>
                c.updateMultilingualGlossary('g-1', { dictionaries: [d] }),
        ],
        [
            'updateMultilingualGlossaryDictionary',
            (c: deepl.DeepLClient, d: deepl.MultilingualGlossaryDictionaryEntries) =>
                c.updateMultilingualGlossaryDictionary('g-1', d),
        ],
        [
            'replaceMultilingualGlossaryDictionary',
            (c: deepl.DeepLClient, d: deepl.MultilingualGlossaryDictionaryEntries) =>
                c.replaceMultilingualGlossaryDictionary('g-1', d),
        ],
    ])('%s throws ArgumentError for an empty dictionary language', async (_, call) => {
        for (const field of ['sourceLangCode', 'targetLangCode']) {
            const bad = { ...dict, [field]: '' };
            await expect(call(makeDeeplClient(), bad)).rejects.toBeInstanceOf(deepl.ArgumentError);
        }
    });
});
