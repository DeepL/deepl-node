// Copyright 2026 DeepL SE (https://www.deepl.com)
// Use of this source code is governed by an MIT
// license that can be found in the LICENSE file.

import * as deepl from 'deepl-node';

import { isStale, quotaRetryLimitMs, withQuotaRetry } from '../realApi/quotaRetry';

// Checks the real-API suite's retry on HTTP 456 without sending requests or waiting.
describe('real-API quota retry', () => {
    let delays: number[];
    const sleep = async (ms: number) => {
        delays.push(ms);
    };
    const quotaError = () => new deepl.QuotaExceededError('Quota exceeded');

    beforeEach(() => {
        delays = [];
    });

    it('retries until the quota is available and cleans up once', async () => {
        let calls = 0;
        let cleanUps = 0;
        const result = await withQuotaRetry(
            async () => {
                expect(cleanUps).toBe(calls === 0 ? 0 : 1);
                calls++;
                if (calls < 3) throw quotaError();
                return 'created';
            },
            async () => {
                cleanUps++;
                throw new Error('a failed cleanup is ignored');
            },
            quotaRetryLimitMs,
            sleep,
        );
        expect([result, calls, cleanUps]).toEqual(['created', 3, 1]);
        expect(delays).toHaveLength(2);
        for (const delay of delays) {
            expect(delay).toBeGreaterThanOrEqual(10000);
            expect(delay).toBeLessThanOrEqual(30000);
        }
    });

    it('retries an example document import that created no job', async () => {
        let calls = 0;
        await withQuotaRetry(
            async () => {
                calls++;
                if (calls < 2) {
                    throw new deepl.ExampleDocumentJobError(
                        'failed',
                        undefined,
                        undefined,
                        quotaError(),
                    );
                }
            },
            undefined,
            quotaRetryLimitMs,
            sleep,
        );
        expect(calls).toBe(2);
    });

    it('gives up when the quota stays exceeded and keeps the original error', async () => {
        let calls = 0;
        const original = quotaError();
        const error = await withQuotaRetry(
            async () => {
                calls++;
                throw original;
            },
            undefined,
            quotaRetryLimitMs,
            sleep,
        ).catch((e: Error) => e);
        expect((error as Error).message).toContain('quota as exceeded');
        expect((error as Error).message).toContain('Quota exceeded');
        expect((error as Error & { cause?: unknown }).cause).toBe(original);
        expect(delays).toHaveLength(calls - 1);
        const waited = delays.reduce((sum, delay) => sum + delay, 0);
        expect(waited).toBeGreaterThan(quotaRetryLimitMs - 30000);
        expect(waited).toBeLessThanOrEqual(quotaRetryLimitMs);
    });

    it('does not retry other errors', async () => {
        const errors = [
            new deepl.AuthorizationError('Forbidden'),
            new deepl.ExampleDocumentJobError('failed', 'job-id', undefined, quotaError()),
        ];
        for (const original of errors) {
            let calls = 0;
            const error = await withQuotaRetry(
                async () => {
                    calls++;
                    throw original;
                },
                undefined,
                quotaRetryLimitMs,
                sleep,
            ).catch((e: Error) => e);
            expect([error, calls]).toEqual([original, 1]);
        }
        expect(delays).toEqual([]);
    });

    it.each([
        ['sdktest-node-202612281054-abc123-exampleDocument', 61, true],
        ['sdktest-node-202612281054-abc123-exampleDocument', 59, false],
        ['sdktest-java-202612281054-abc123-exampleDocument', 600, false],
        ['customer document', 600, false],
    ])('treats %s created %i minutes ago as stale: %s', (name, ageMinutes, stale) => {
        const now = new Date('2026-12-29T12:00:00Z');
        const created = new Date(now.getTime() - ageMinutes * 60000);
        expect(isStale(name, created, now)).toBe(stale);
        expect(isStale(name, undefined, now)).toBe(false);
    });
});
