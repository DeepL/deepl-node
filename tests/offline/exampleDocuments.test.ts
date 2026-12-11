// Copyright 2026 DeepL SE (https://www.deepl.com)
// Use of this source code is governed by an MIT
// license that can be found in the LICENSE file.

import * as deepl from 'deepl-node';

import fs from 'fs';
import nock from 'nock';
import os from 'os';
import path from 'path';

import { makeDeeplClient, serverUrl } from './client';

const storageUrl = 'https://storage.example';
const text = 'Liebe Mitglieder, willkommen zum Newsletter.';

const documentReply = {
    example_document_id: '32f1815a-be0b-4ed8-9e73-d375f0131295',
    name: 'Member newsletter',
    source_language: 'de',
    creation_time: '2026-11-19T09:38:46.107Z',
};

const documentInfo: deepl.ExampleDocumentInfo = {
    exampleDocumentId: 'ex-1',
    name: 'Member newsletter',
    sourceLanguage: 'de',
    creationTime: new Date('2026-11-19T09:38:46.107Z'),
};

function jobReply(status: string, extra: Record<string, unknown> = {}) {
    return {
        job_id: 'job-1',
        product: 'example_document',
        operation: 'import',
        creation_time: '2026-11-19T09:37:09.355Z',
        updated_time: '2026-11-19T09:38:46.107Z',
        source_file: { content_type: 'text/plain', content_length: 1070 },
        parameters: { display_name: 'Member newsletter' },
        results: [{ status, ...extra }],
    };
}

function tempDir(): string {
    return fs.mkdtempSync(path.join(os.tmpdir(), 'deepl-node-example-document-test-'));
}

describe('DeepLClient.listExampleDocuments', () => {
    it('sends no query by default and parses the spec example', async () => {
        nock(serverUrl, { reqheaders: { authorization: 'DeepL-Auth-Key k' } })
            .get('/v3/example_documents')
            .query({})
            .reply(200, {
                example_documents: [
                    documentReply,
                    {
                        example_document_id: '2c4f8a16-7d3b-4e59-a1c0-6b9d5e8f3a72',
                        name: 'Annual report 2025',
                        source_language: 'en',
                        creation_time: '2026-10-15T09:40:40.922Z',
                    },
                ],
                total_count: 2,
            });

        const result = await makeDeeplClient().listExampleDocuments();

        expect(result).toEqual([
            {
                exampleDocumentId: '32f1815a-be0b-4ed8-9e73-d375f0131295',
                name: 'Member newsletter',
                sourceLanguage: 'de',
                creationTime: new Date('2026-11-19T09:38:46.107Z'),
            },
            {
                exampleDocumentId: '2c4f8a16-7d3b-4e59-a1c0-6b9d5e8f3a72',
                name: 'Annual report 2025',
                sourceLanguage: 'en',
                creationTime: new Date('2026-10-15T09:40:40.922Z'),
            },
        ]);
    });

    it('sends page and page_size', async () => {
        nock(serverUrl)
            .get('/v3/example_documents')
            .query({ page: '2', page_size: '5' })
            .reply(200, { example_documents: [] });

        expect(await makeDeeplClient().listExampleDocuments(2, 5)).toEqual([]);
    });
});

describe('DeepLClient.getExampleDocument', () => {
    it.each([
        ['an ID', 'ex-1'],
        ['an ExampleDocumentInfo', documentInfo],
    ])('requests the document path for %s', async (_, exampleDocument) => {
        nock(serverUrl).get('/v3/example_documents/ex-1').reply(200, documentReply);

        const result = await makeDeeplClient().getExampleDocument(exampleDocument);

        expect(result.exampleDocumentId).toBe('32f1815a-be0b-4ed8-9e73-d375f0131295');
    });

    it('throws ArgumentError for an empty ID', async () => {
        await expect(makeDeeplClient().getExampleDocument('')).rejects.toThrow(deepl.ArgumentError);
    });
});

describe('DeepLClient.deleteExampleDocument', () => {
    it.each([
        ['an ID', 'ex-1'],
        ['an ExampleDocumentInfo', documentInfo],
    ])('sends DELETE to the document path for %s', async (_, exampleDocument) => {
        const scope = nock(serverUrl).delete('/v3/example_documents/ex-1').reply(204);

        await makeDeeplClient().deleteExampleDocument(exampleDocument);

        expect(scope.isDone()).toBe(true);
    });

    it('throws ArgumentError for an empty ID', async () => {
        await expect(makeDeeplClient().deleteExampleDocument('')).rejects.toThrow(
            deepl.ArgumentError,
        );
    });
});

describe('DeepLClient.createExampleDocumentImport', () => {
    it('sends only the file name and length when there are no options', async () => {
        nock(serverUrl)
            .post('/v3/example_documents/import', (body) => {
                expect(body).toEqual({
                    source_file: { file_name: 'newsletter.txt', content_length: 1070 },
                });
                return true;
            })
            .reply(202, { job_id: 'job-1', upload_url: `${storageUrl}/upload` });

        await makeDeeplClient().createExampleDocumentImport('newsletter.txt', 1070);
    });

    it('sends contentType and displayName, and parses the import', async () => {
        nock(serverUrl)
            .post('/v3/example_documents/import', (body) => {
                expect(body).toEqual({
                    source_file: {
                        file_name: 'newsletter.txt',
                        content_type: 'text/plain',
                        content_length: 1070,
                    },
                    parameters: { display_name: 'Member newsletter' },
                });
                return true;
            })
            .reply(202, {
                job_id: '31909c14-3f7e-4a1f-8b08-38f04ced7f45',
                upload_url: `${storageUrl}/upload`,
                expires_at: '2026-11-19T09:52:09.410Z',
            });

        const result = await makeDeeplClient().createExampleDocumentImport('newsletter.txt', 1070, {
            contentType: 'text/plain',
            displayName: 'Member newsletter',
        });

        expect(result).toEqual({
            jobId: '31909c14-3f7e-4a1f-8b08-38f04ced7f45',
            uploadUrl: `${storageUrl}/upload`,
            expiresAt: new Date('2026-11-19T09:52:09.410Z'),
        });
    });

    it.each([
        ['an empty fileName', '', 10],
        ['a contentLength of 0', 'a.txt', 0],
    ])('throws ArgumentError for %s before any request', async (_, fileName, contentLength) => {
        await expect(
            makeDeeplClient().createExampleDocumentImport(fileName, contentLength),
        ).rejects.toThrow(deepl.ArgumentError);
    });
});

describe('DeepLClient.uploadExampleDocumentFile', () => {
    it('puts the file as application/octet-stream by default, without credentials', async () => {
        nock(storageUrl, { badheaders: ['authorization'] })
            .matchHeader('content-type', 'application/octet-stream')
            .put('/upload', text)
            .reply(200);

        await makeDeeplClient().uploadExampleDocumentFile(
            { jobId: 'job-1', uploadUrl: `${storageUrl}/upload` },
            Buffer.from(text),
        );
    });
});

describe('DeepLClient.getExampleDocumentJob', () => {
    it('parses a completed job with exampleDocumentId and skippedChunkCount as done', async () => {
        nock(serverUrl)
            .get('/v3/example_documents/jobs/job-1')
            .reply(
                200,
                jobReply('completed', {
                    example_document_id: 'ex-1',
                    skipped_chunk_count: 3,
                    unknown_field: 'ignored',
                }),
            );

        const job = await makeDeeplClient().getExampleDocumentJob('job-1');

        expect(job).toMatchObject({
            jobId: 'job-1',
            operation: 'import',
            product: 'example_document',
            creationTime: new Date('2026-11-19T09:37:09.355Z'),
            updatedTime: new Date('2026-11-19T09:38:46.107Z'),
            displayName: 'Member newsletter',
            sourceContentType: 'text/plain',
            sourceContentLength: 1070,
            status: 'completed',
            exampleDocumentId: 'ex-1',
        });
        expect(job.results).toEqual([
            {
                status: 'completed',
                requiredAction: undefined,
                errorMessage: undefined,
                exampleDocumentId: 'ex-1',
                skippedChunkCount: 3,
            },
        ]);
        expect([job.done(), job.ok()]).toEqual([true, true]);
    });

    it('parses a failed job with its error message as not ok', async () => {
        nock(serverUrl)
            .get('/v3/example_documents/jobs/job-1')
            .reply(
                200,
                jobReply('failed', {
                    error: { message: 'The uploaded document could not be read.' },
                }),
            );

        const job = await makeDeeplClient().getExampleDocumentJob('job-1');

        expect(job.result?.errorMessage).toBe('The uploaded document could not be read.');
        expect(job.exampleDocumentId).toBeUndefined();
        expect([job.done(), job.ok()]).toEqual([false, false]);
    });

    it('keeps an unknown status as sent', async () => {
        nock(serverUrl)
            .get('/v3/example_documents/jobs/job-1')
            .reply(200, jobReply('something_new'));

        const job = await makeDeeplClient().getExampleDocumentJob('job-1');

        // Compiles only while result.status admits strings outside ExampleDocumentJobStatus.
        const expected: deepl.ExampleDocumentJobResult['status'] = 'something_new';
        expect(job.result?.status).toBe(expected);
        expect([job.status, job.done(), job.ok()]).toEqual(['something_new', false, true]);
    });

    it('throws ArgumentError when the job ID is empty', async () => {
        await expect(makeDeeplClient().getExampleDocumentJob('')).rejects.toThrow(
            deepl.ArgumentError,
        );
    });
});

describe('DeepLClient.importExampleDocumentFromFilepath', () => {
    it('sends the import, uploads the file and waits for the job', async () => {
        const inputPath = path.join(tempDir(), 'newsletter.txt');
        fs.writeFileSync(inputPath, text);
        nock(serverUrl)
            .post('/v3/example_documents/import', {
                source_file: { file_name: 'newsletter.txt', content_length: text.length },
                parameters: { display_name: 'Member newsletter' },
            })
            .reply(202, { job_id: 'job-1', upload_url: `${storageUrl}/upload` });
        nock(storageUrl)
            .matchHeader('content-type', 'application/octet-stream')
            .put('/upload', text)
            .reply(200);
        nock(serverUrl)
            .get('/v3/example_documents/jobs/job-1')
            .reply(200, jobReply('completed', { example_document_id: 'ex-1' }));

        const job = await makeDeeplClient().importExampleDocumentFromFilepath(inputPath, {
            displayName: 'Member newsletter',
        });

        expect(job.exampleDocumentId).toBe('ex-1');
    });

    it('rejects with ArgumentError for a missing input file before any request', async () => {
        const inputPath = path.join(tempDir(), 'missing.txt');

        const error = await makeDeeplClient()
            .importExampleDocumentFromFilepath(inputPath)
            .catch((e) => e);

        expect(error).toBeInstanceOf(deepl.ArgumentError);
        expect(error.error).toMatchObject({ code: 'ENOENT', path: inputPath });
    });

    it('rejects with ExampleDocumentJobError wrapping EISDIR before any request when the input path is a directory', async () => {
        const error = await makeDeeplClient()
            .importExampleDocumentFromFilepath(tempDir())
            .catch((e) => e);

        expect(error).toBeInstanceOf(deepl.ExampleDocumentJobError);
        expect(error.jobId).toBeUndefined();
        expect(error.job).toBeUndefined();
        expect(error.error).toMatchObject({ code: 'EISDIR' });
    });

    it('wraps the ArgumentError for a Buffer without fileName or displayName', async () => {
        const error = await makeDeeplClient()
            .importExampleDocumentFromFilepath(Buffer.from(text))
            .catch((e) => e);

        expect(error).toBeInstanceOf(deepl.ExampleDocumentJobError);
        expect(error.jobId).toBeUndefined();
        expect(error.job).toBeUndefined();
        expect(error.error).toBeInstanceOf(deepl.ArgumentError);
    });

    it('rejects with ExampleDocumentJobError carrying the job when the import fails', async () => {
        nock(serverUrl)
            .post('/v3/example_documents/import')
            .reply(202, { job_id: 'job-1', upload_url: `${storageUrl}/upload` });
        nock(storageUrl).put('/upload').reply(200);
        nock(serverUrl)
            .get('/v3/example_documents/jobs/job-1')
            .reply(200, jobReply('failed', { error: { message: 'unreadable' } }));

        const error = await makeDeeplClient()
            .importExampleDocumentFromFilepath(Buffer.from(text), { fileName: 'a.txt' })
            .catch((e) => e);

        expect(error).toBeInstanceOf(deepl.ExampleDocumentJobError);
        expect(error.message).toBe('unreadable');
        expect(error.jobId).toBe('job-1');
        expect(error.job).toMatchObject({ jobId: 'job-1', status: 'failed' });
        expect(error.error).toBeInstanceOf(deepl.DeepLError);
    });

    it('carries the job ID but no job status when the upload fails', async () => {
        nock(serverUrl)
            .post('/v3/example_documents/import')
            .reply(202, { job_id: 'job-1', upload_url: `${storageUrl}/upload` });
        nock(storageUrl).put('/upload').reply(403, 'expired');

        const error = await makeDeeplClient({ maxRetries: 0 })
            .importExampleDocumentFromFilepath(Buffer.from(text), { fileName: 'a.txt' })
            .catch((e) => e);

        expect(error).toBeInstanceOf(deepl.ExampleDocumentJobError);
        expect(error.jobId).toBe('job-1');
        expect(error.job).toBeUndefined();
        expect([error.httpStatusCode, error.shouldRetry]).toEqual([403, false]);
    });
});
