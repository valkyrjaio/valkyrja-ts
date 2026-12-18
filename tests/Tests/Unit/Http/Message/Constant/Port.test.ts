/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, it } from 'vitest';

import { Port } from '../../../../../../src/Valkyrja/Http/Message/Constant/Port.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('Port', () => {
    it.for(VectorLoaderFixture.provide('http.message.constant.port.value'))(
        'value: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(
                vectorCase,
                context,
                (input: unknown) => (Port as unknown as Record<string, unknown>)[String(input)],
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.constant.port.is-valid'))(
        'is-valid: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) =>
                Port.isValid(Number(input)),
            );
        },
    );
});
