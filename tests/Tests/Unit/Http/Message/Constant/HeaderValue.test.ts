/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HeaderValue } from '../../../../../../src/Valkyrja/Http/Message/Constant/HeaderValue.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('HeaderValue', () => {
    it('exposes the bearer authorization scheme', () => {
        expect(HeaderValue.BEARER).toBe('Bearer');
    });

    it.for(VectorLoaderFixture.provide('http.message.constant.header-value.value'))(
        'value: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(
                vectorCase,
                context,
                (input: unknown) => (HeaderValue as unknown as Record<string, unknown>)[String(input)],
            );
        },
    );
});
