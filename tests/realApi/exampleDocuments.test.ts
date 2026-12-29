// Copyright 2026 DeepL SE (https://www.deepl.com)
// Use of this source code is governed by an MIT
// license that can be found in the LICENSE file.

import fs from 'fs';
import os from 'os';
import path from 'path';

import { makeDeeplClient } from './client';
import { getUniqueName } from './helpers';
import { deleteStaleExampleDocuments, quotaRetryLimitMs, withQuotaRetry } from './quotaRetry';

const exampleText =
    'Liebe Mitglieder,\n\nwir freuen uns, Ihnen den neuen Newsletter zu präsentieren. ' +
    'In dieser Ausgabe berichten wir über die Jahresversammlung und die kommenden Termine.\n';

const jobTimeout = 180000;
// Leaves room for the wait while the shared account's quota of stored items is full.
const importFlowTimeout = 240000 + quotaRetryLimitMs + 60000;

describe('DeepLClient example documents', () => {
    it(
        'sends the example document requests: import, get, list and delete',
        async () => {
            const client = makeDeeplClient();
            const name = getUniqueName('exampleDocument');
            const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'deepl-node-exdoc-test-'));
            const inputPath = path.join(tempDir, 'newsletter.txt');
            fs.writeFileSync(inputPath, exampleText);
            let exampleDocumentId: string | undefined;
            try {
                const job = await withQuotaRetry(
                    () =>
                        client.importExampleDocumentFromFilepath(inputPath, {
                            displayName: name,
                            timeoutMs: jobTimeout,
                        }),
                    () => deleteStaleExampleDocuments(client),
                );
                exampleDocumentId = job.exampleDocumentId;
                expect(job.status).toBe('completed');
                expect(exampleDocumentId).toEqual(expect.any(String));
                const id = exampleDocumentId as string;

                const fetched = await client.getExampleDocument(id);
                expect(fetched.exampleDocumentId).toBe(id);
                expect(fetched.name).toBe(name);

                let listed = false;
                for (let page = 0; !listed && page < 20; page++) {
                    const documents = await client.listExampleDocuments(page, 100);
                    if (documents.length === 0) break;
                    listed = documents.some((document) => document.exampleDocumentId === id);
                }
                expect(listed).toBe(true);

                await client.deleteExampleDocument(fetched);
                exampleDocumentId = undefined;
            } finally {
                if (exampleDocumentId !== undefined) {
                    await client.deleteExampleDocument(exampleDocumentId).catch(() => undefined);
                }
            }
        },
        importFlowTimeout,
    );
});
