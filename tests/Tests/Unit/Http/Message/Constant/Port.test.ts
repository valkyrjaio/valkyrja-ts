/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { Port } from '../../../../../../src/Valkyrja/Http/Message/Constant/Port.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('Port', () => {
    it.each([
        [0, false],
        [1, true],
        [80.5, false],
        [65535, true],
        [65536, false],
    ])('answers whether %d is valid', (port, expected) => {
        expect(Port.isValid(port)).toBe(expected);
    });

    it.for(VectorLoaderFixture.provide('http.message.constant.port.value'))(
        'value: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(
                vectorCase,
                context,
                (input) => (Port as unknown as Record<string, unknown>)[String(input)],
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.constant.port.is-valid'))(
        'is-valid: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => Port.isValid(Number(input)));
        },
    );
});
