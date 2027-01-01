/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HeaderFactory } from '../../../../../../../src/Valkyrja/Http/Message/Header/Factory/HeaderFactory.ts';
import { HttpHeaderInvalidNameException } from '../../../../../../../src/Valkyrja/Http/Message/Header/Throwable/Exception/HttpHeaderInvalidNameException.ts';
import { HttpHeaderInvalidValueException } from '../../../../../../../src/Valkyrja/Http/Message/Header/Throwable/Exception/HttpHeaderInvalidValueException.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('HeaderFactory', () => {
    it('marshals HTTP_ and content headers from server values', () => {
        const headers = HeaderFactory.marshalHeaders({
            HTTP_ACCEPT: 'text/html',
            CONTENT_TYPE: 'application/json',
            CONTENT_LENGTH: 42,
            CONTENT_MD5: 'Q2hlY2sgSW50ZWdyaXR5IQ==',
            REQUEST_METHOD: 'GET',
        });

        expect(headers).toStrictEqual({
            accept: 'text/html',
            'content-type': 'application/json',
            'content-length': '42',
            'content-md5': 'Q2hlY2sgSW50ZWdyaXR5IQ==',
        });
    });

    it.each([
        ['a null character', 'he\x00llo', 'hello'],
        ['a unit separator', 'he\x1Fllo', 'hello'],
        ['a delete character', 'he\x7Fllo', 'hello'],
        ['the character 255', 'he\xFFllo', 'hello'],
        ['a bare carriage return', 'a\rb', 'ab'],
        ['a bare line feed', 'a\nb', 'ab'],
        ['a line break that starts another header', 'a\r\nX-Injected: b', 'aX-Injected: b'],
        ['a folded line with a space', 'line\r\n cont', 'line cont'],
        ['a folded line with a tab', 'line\r\n\tcont', 'line\tcont'],
    ])('removes %s from a value', (_, value, expected) => {
        expect(HeaderFactory.filterValue(value)).toBe(expected);
        expect(HeaderFactory.isValidValue(value)).toBe(false);
        expect(HeaderFactory.isValidValue(expected)).toBe(true);
    });

    it('asserts that a header value is valid', () => {
        expect(() => {
            HeaderFactory.assertValidValue('text/html');
        }).not.toThrow();
        expect(() => {
            HeaderFactory.assertValidValue('bad\nvalue');
        }).toThrow(new HttpHeaderInvalidValueException('"bad\nvalue" is not valid header value'));
    });

    it('validates header names', () => {
        expect(HeaderFactory.isValidName('Content-Type')).toBe(true);
        expect(HeaderFactory.isValidName('')).toBe(false);
        expect(HeaderFactory.isValidName('Bad Name')).toBe(false);
        expect(() => {
            HeaderFactory.assertValidName('Bad Name');
        }).toThrow(new HttpHeaderInvalidNameException('"Bad Name" is not valid header name'));
    });

    it.for(VectorLoaderFixture.provide('http.message.header.factory.header-factory.assert-valid-name'))(
        'assert-valid-name: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                HeaderFactory.assertValidName(String(input));

                return null;
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.factory.header-factory.assert-valid-value'))(
        'assert-valid-value: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                HeaderFactory.assertValidValue(String(input));

                return null;
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.factory.header-factory.filter-value'))(
        'filter-value: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                HeaderFactory.filterValue(String(input)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.factory.header-factory.is-valid-name'))(
        'is-valid-name: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                HeaderFactory.isValidName(String(input)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.factory.header-factory.is-valid-value'))(
        'is-valid-value: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                HeaderFactory.isValidValue(String(input)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.factory.header-factory.marshal-headers'))(
        'marshal-headers: $id',
        async (vectorCase, context) => {
            // TS marshalHeaders returns each header line already, so the result is the projection.
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                HeaderFactory.marshalHeaders(input as Record<string, string>),
            );
        },
    );
});
