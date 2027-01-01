/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { Port } from '../../../../../../../src/Valkyrja/Http/Message/Uri/Type/Port.ts';
import { HttpUriInvalidPortException } from '../../../../../../../src/Valkyrja/Http/Message/Uri/Throwable/Exception/HttpUriInvalidPortException.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('Port', () => {
    it('accepts a valid port and exposes its value', () => {
        const port = new Port(8080);

        expect(port.asValue()).toBe(8080);
        expect(port.asFlatValue()).toBe(8080);
    });

    it('rejects out-of-range ports', () => {
        expect(() => new Port(0)).toThrow(HttpUriInvalidPortException);
        expect(() => new Port(70000)).toThrow(HttpUriInvalidPortException);
    });

    it('rejects a fractional port', () => {
        expect(() => new Port(80.5)).toThrow(HttpUriInvalidPortException);
        expect(() => Port.fromValue(80.5)).toThrow(HttpUriInvalidPortException);
    });

    it('creates a port from a numeric value', () => {
        expect(Port.fromValue(443).asValue()).toBe(443);
    });

    it('rejects non-numeric values', () => {
        expect(() => Port.fromValue('80')).toThrow(
            new HttpUriInvalidPortException('Int expected value of type `string` provided'),
        );
    });
});

describe('Port vectors', () => {
    it.for(VectorLoaderFixture.provide('http.message.uri.type.port.from-value'))(
        'from-value: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                return Port.fromValue(input).asValue();
            });
        },
    );
});
