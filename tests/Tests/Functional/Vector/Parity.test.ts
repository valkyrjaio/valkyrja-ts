/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { VectorLoaderFixture } from '../../Fixtures/Vector/VectorLoaderFixture.ts';

/**
 * Get every operation id that a test passes to VectorLoaderFixture.provide().
 */
function getConsumedOperations(): string[] {
    const testsDirectory = fileURLToPath(new URL('../../', import.meta.url));
    const files = readdirSync(testsDirectory, { recursive: true, encoding: 'utf8' }).filter((file): boolean =>
        file.endsWith('.test.ts'),
    );
    const operations: string[] = [];

    for (const file of files) {
        const contents = readFileSync(join(testsDirectory, file), 'utf8');

        // Prettier moves a long operation id onto its own line, with a trailing comma.
        for (const match of contents.matchAll(/VectorLoaderFixture\.provide\(\s*'([^']+)',?\s*\)/g)) {
            operations.push(match[1] ?? '');
        }
    }

    return operations;
}

describe('Parity', () => {
    it('the checkout is at the pinned revision', ({ skip }) => {
        const loader = VectorLoaderFixture.fromEnvironment();
        const revision = loader.getCheckoutRevision();

        if (revision === null) {
            skip('The architecture checkout is not a git checkout, so its revision is unknown.');
        }

        expect(
            revision,
            'The architecture checkout is not at the revision that parity.json pins, so the vectors may differ from CI.',
        ).toBe(loader.getPinnedRevision());
        expect(
            loader.getCheckoutChanges(),
            'The architecture checkout has local changes, so the vectors may differ from CI.',
        ).toStrictEqual([]);
    });

    it('the manifest declares only known components', () => {
        const loader = VectorLoaderFixture.fromEnvironment();
        const known = loader.getKnownComponents();
        const unknown = loader.getDeclaredComponents().filter((component): boolean => !known.includes(component));

        expect(unknown, `No vectors exist for: ${unknown.join(', ')}`).toStrictEqual([]);
    });

    it('the manifest declares only known adapters', () => {
        const unknown = VectorLoaderFixture.fromEnvironment().getUnknownAdapters();

        expect(unknown, `No vectors exist for the adapters: ${unknown.join(', ')}`).toStrictEqual([]);
    });

    it.for(VectorLoaderFixture.fromEnvironment().getKnownComponents())(
        'every operation of %s has a consumer',
        (component: string, { skip }) => {
            const loader = VectorLoaderFixture.fromEnvironment();
            const consumed = getConsumedOperations();
            const missing = loader
                .getOperations(component)
                .filter((operation): boolean => !consumed.includes(operation));

            if (!loader.getDeclaredComponents().includes(component)) {
                skip(
                    `Gap: parity.json does not declare the component \`${component}\`. No test consumes: ${missing.join(', ')}`,
                );
            }

            expect(missing, 'Every operation of a declared component needs a consumer').toStrictEqual([]);
        },
    );
});
