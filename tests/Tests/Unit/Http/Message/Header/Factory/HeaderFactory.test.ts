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
            REQUEST_METHOD: 'GET',
        });

        expect(headers).toStrictEqual({
            accept: 'text/html',
            'content-type': 'application/json',
            'content-length': '42',
        });
    });

    it('strips control characters but keeps obs-fold whitespace', () => {
        expect(HeaderFactory.filterValue('he\x00llo')).toBe('hello');
        expect(HeaderFactory.filterValue('line\r\n\tcont')).toBe('line\r\n\tcont');
        // obs-fold with a space, and a bare carriage return that is not part of a fold
        expect(HeaderFactory.filterValue('line\r\n cont')).toBe('line\r\n cont');
        expect(HeaderFactory.filterValue('a\rb')).toBe('ab');
    });

    it('validates header values', () => {
        expect(HeaderFactory.isValidValue('text/html')).toBe(true);
        expect(HeaderFactory.isValidValue('bad\nvalue')).toBe(false);
        expect(HeaderFactory.isValidValue('bad\x01value')).toBe(false);
        expect(() => {
            HeaderFactory.assertValidValue('bad\nvalue');
        }).toThrow(HttpHeaderInvalidValueException);
    });

    it('validates header names', () => {
        expect(HeaderFactory.isValidName('Content-Type')).toBe(true);
        expect(HeaderFactory.isValidName('')).toBe(false);
        expect(HeaderFactory.isValidName('Bad Name')).toBe(false);
        expect(() => {
            HeaderFactory.assertValidName('Bad Name');
        }).toThrow(HttpHeaderInvalidNameException);
    });

    it.for(VectorLoaderFixture.provide('http.message.header.factory.header-factory.assert-valid-name'))(
        'assert-valid-name: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) => {
                HeaderFactory.assertValidName(String(input));

                return null;
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.factory.header-factory.assert-valid-value'))(
        'assert-valid-value: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) => {
                HeaderFactory.assertValidValue(String(input));

                return null;
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.factory.header-factory.filter-value'))(
        'filter-value: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) =>
                HeaderFactory.filterValue(String(input)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.factory.header-factory.is-valid-name'))(
        'is-valid-name: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) =>
                HeaderFactory.isValidName(String(input)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.factory.header-factory.is-valid-value'))(
        'is-valid-value: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) =>
                HeaderFactory.isValidValue(String(input)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.factory.header-factory.marshal-headers'))(
        'marshal-headers: $id',
        async (vectorCase, context) => {
            // TS marshalHeaders returns each header line already, so the result is the projection.
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) =>
                HeaderFactory.marshalHeaders(input as Record<string, string>),
            );
        },
    );
});
