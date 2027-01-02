/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { VectorDefectException } from '@valkyrjaio/ci-forseti/Throwable/Exception/VectorDefectException.ts';
import { VectorFailureException } from '@valkyrjaio/ci-forseti/Throwable/Exception/VectorFailureException.ts';
import { describe, expect, it } from 'vitest';

import { VectorAssertFixture } from '../../Fixtures/Vector/VectorAssertFixture.ts';

describe('VectorAssertFixture', () => {
    describe('named values', () => {
        enum Color {
            RED = 1,
        }

        it('returns the value that a name holds', () => {
            expect(VectorAssertFixture.getNamedValue(Color, 'RED')).toBe(Color.RED);
        });

        it.each(['BLUE', 'toString', '1', undefined])('reports a defect for the name %s', (name) => {
            expect(() => VectorAssertFixture.getNamedValue(Color, name)).toThrow(VectorDefectException);
        });
    });

    describe('steps', () => {
        const target = {
            total: 1,
            add(value = 1): number {
                this.total += value;

                return this.total;
            },
        };

        it('calls each method on the target, and projects each result', async () => {
            await expect(
                VectorAssertFixture.runVectorSteps(
                    target,
                    [{ call: 'add' }, { call: 'add', args: [3] }],
                    (call, result) => `${call} ${String(result)}`,
                ),
            ).resolves.toStrictEqual(['add 2', 'add 5']);
        });

        it('reports a method that the port does not have', async () => {
            await expect(VectorAssertFixture.runVectorSteps(target, [{ call: 'missing' }])).rejects.toThrow(
                new VectorFailureException(
                    'This port does not implement the operation: a step calls `missing`, which does not exist',
                ),
            );
        });
    });
});
