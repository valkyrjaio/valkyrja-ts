/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, it } from 'vitest';

import { ContentTypeValue } from '../../../../../../src/Valkyrja/Http/Message/Constant/ContentTypeValue.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('ContentTypeValue', () => {
    it.for(VectorLoaderFixture.provide('http.message.constant.content-type-value.value'))(
        'value: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(
                vectorCase,
                context,
                (input: unknown) => (ContentTypeValue as unknown as Record<string, unknown>)[String(input)],
            );
        },
    );
});
