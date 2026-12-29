// Copyright 2026 DeepL SE (https://www.deepl.com)
// Use of this source code is governed by an MIT
// license that can be found in the LICENSE file.

import * as deepl from 'deepl-node';

/*
 * The client library pipelines share one test account with a limit on the number of stored
 * example documents and translation memories, so creating one can fail briefly with HTTP 456 when
 * pipelines overlap. These helpers retry such a creation; a lasting quota error still fails.
 */

/** Prefix of the names of all resources created by this suite. */
export const namePrefix = 'sdktest-node-';

/** Age after which a resource of this suite is no longer used by any test run. */
const staleAgeMs = 60 * 60 * 1000;

/** Longest total time to wait between retries. */
export const quotaRetryLimitMs = 10 * 60 * 1000;

const realSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** HTTP 456, directly or as the cause of an example document import that created no job. */
function isQuotaExceeded(error: unknown): boolean {
    return (
        error instanceof deepl.QuotaExceededError ||
        (error instanceof deepl.ExampleDocumentJobError &&
            error.jobId === undefined &&
            error.error instanceof deepl.QuotaExceededError)
    );
}

/**
 * Calls `create`, retrying after a random 10 to 30 s while it fails with HTTP 456, for at most
 * `limitMs` of waiting. `create` must not have created anything when it fails with HTTP 456.
 * `cleanUp` runs once before the first retry to delete items earlier runs left behind; it is best
 * effort and its failures are ignored.
 */
export async function withQuotaRetry<T>(
    create: () => Promise<T>,
    cleanUp?: () => Promise<void>,
    limitMs = quotaRetryLimitMs,
    sleep: (ms: number) => Promise<void> = realSleep,
): Promise<T> {
    let waitedMs = 0;
    for (let attempt = 1; ; attempt++) {
        try {
            return await create();
        } catch (error) {
            if (!isQuotaExceeded(error)) throw error;
            const nextMs = 10000 + Math.random() * 20000;
            if (waitedMs + nextMs > limitMs) {
                throw new Error(
                    `The API still reported the quota as exceeded after ${attempt} attempts over ` +
                        `${Math.round(waitedMs / 1000)} s: ${(error as Error).message}`,
                    { cause: error },
                );
            }
            if (attempt === 1 && cleanUp) {
                await cleanUp().catch(() => undefined);
            }
            await sleep(nextMs);
            waitedMs += nextMs;
        }
    }
}

/** Whether a resource was left behind by this suite: it has our prefix and is older than 1 hour. */
export function isStale(name: string, creationTime: Date | undefined, now: Date): boolean {
    return (
        name.startsWith(namePrefix) &&
        creationTime !== undefined &&
        now.getTime() - creationTime.getTime() > staleAgeMs
    );
}

async function deleteStale<T extends { name: string; creationTime?: Date }>(
    list: (page: number) => Promise<T[]>,
    remove: (item: T) => Promise<void>,
): Promise<void> {
    const now = new Date();
    const stale: T[] = [];
    for (let page = 0; page < 20; page++) {
        const items = await list(page);
        if (items.length === 0) break;
        stale.push(...items.filter((item) => isStale(item.name, item.creationTime, now)));
    }
    for (const item of stale) {
        // Best effort per item: another run may have deleted it first, or deleting it may fail
        // transiently; either way the remaining stale items are still deleted.
        await remove(item).catch(() => undefined);
    }
}

export function deleteStaleExampleDocuments(client: deepl.DeepLClient): Promise<void> {
    return deleteStale(
        (page) => client.listExampleDocuments(page, 100),
        (item) => client.deleteExampleDocument(item),
    );
}

export function deleteStaleTranslationMemories(client: deepl.DeepLClient): Promise<void> {
    return deleteStale(
        (page) => client.listTranslationMemories(page, 100),
        (item) => client.deleteTranslationMemory(item),
    );
}
