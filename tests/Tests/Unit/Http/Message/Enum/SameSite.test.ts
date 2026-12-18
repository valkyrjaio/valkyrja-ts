/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { SameSite } from '../../../../../../src/Valkyrja/Http/Message/Enum/SameSite.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('SameSite', () => {
    it('exposes the same-site policy values', () => {
        expect(SameSite.NONE).toBe('none');
        expect(SameSite.LAX).toBe('lax');
        expect(SameSite.STRICT).toBe('strict');
    });

    it.for(VectorLoaderFixture.provide('http.message.enum.same-site.value'))(
        'value: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(
                vectorCase,
                context,
                (input: unknown) => SameSite[String(input) as keyof typeof SameSite],
            );
        },
    );
});
