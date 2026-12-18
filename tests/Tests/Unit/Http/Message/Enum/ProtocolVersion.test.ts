/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, it } from 'vitest';

import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('ProtocolVersion', () => {
    it.for(VectorLoaderFixture.provide('http.message.enum.protocol-version.from'))(
        'from: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, () =>
                VectorAssertFixture.unsupported('TS has no ProtocolVersion.from'),
            );
        },
    );
});
