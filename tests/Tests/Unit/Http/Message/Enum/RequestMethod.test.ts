/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import {
    RequestMethod,
    allRequestMethods,
    requestMethodFrom,
} from '../../../../../../src/Valkyrja/Http/Message/Enum/RequestMethod.ts';
import { HttpRequestInvalidMethodException } from '../../../../../../src/Valkyrja/Http/Message/Request/Throwable/Exception/HttpRequestInvalidMethodException.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('RequestMethod', () => {
    it('exposes the method values', () => {
        expect(RequestMethod.GET).toBe('GET');
        expect(RequestMethod.POST).toBe('POST');
        expect(RequestMethod.ANY).toBe('ANY');
    });

    it('lists every concrete method, excluding ANY', () => {
        const methods = allRequestMethods();

        expect(methods).toContain(RequestMethod.GET);
        expect(methods).toContain(RequestMethod.PATCH);
        expect(methods).not.toContain(RequestMethod.ANY);
        expect(methods).toHaveLength(9);
    });

    it('finds a method by its value', () => {
        expect(requestMethodFrom('GET')).toBe(RequestMethod.GET);
    });

    it.each(['', 'get', 'PURGE'])('rejects the unknown method %j', (value) => {
        expect(() => requestMethodFrom(value)).toThrow(
            new HttpRequestInvalidMethodException(`Unknown request method: ${value}`),
        );
    });

    it.for(VectorLoaderFixture.provide('http.message.enum.request-method.all'))(
        'all: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, () => allRequestMethods());
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.enum.request-method.from'))(
        'from: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => requestMethodFrom(String(input)));
        },
    );
});
