/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import {
    ProtocolVersion,
    protocolVersionFrom,
} from '../../../../../../src/Valkyrja/Http/Message/Enum/ProtocolVersion.ts';
import { HttpMessageInvalidProtocolVersionException } from '../../../../../../src/Valkyrja/Http/Message/Throwable/Exception/HttpMessageInvalidProtocolVersionException.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('ProtocolVersion', () => {
    it('finds a version by its value', () => {
        expect(protocolVersionFrom('1.0')).toBe(ProtocolVersion.V1);
    });

    it.each(['', '1', '2.0'])('rejects the unknown version %j', (value) => {
        expect(() => protocolVersionFrom(value)).toThrow(
            new HttpMessageInvalidProtocolVersionException(`Unknown protocol version: ${value}`),
        );
    });

    it.for(VectorLoaderFixture.provide('http.message.enum.protocol-version.from'))(
        'from: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => protocolVersionFrom(String(input)));
        },
    );
});
