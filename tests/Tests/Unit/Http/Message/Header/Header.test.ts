/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { Header } from '../../../../../../src/Valkyrja/Http/Message/Header/Header.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';
import { HttpHeaderInvalidNameException } from '../../../../../../src/Valkyrja/Http/Message/Header/Throwable/Exception/HttpHeaderInvalidNameException.ts';

import type { ValueContract } from '../../../../../../src/Valkyrja/Http/Message/Header/Value/Contract/ValueContract.ts';

describe('Header', () => {
    it('stores the name and its normalized form', () => {
        const header = new Header('Content-Type', 'text/html');

        expect(header.getName()).toBe('Content-Type');
        expect(header.getNormalizedName()).toBe('content-type');
        expect(header.getValues()).toStrictEqual(['text/html']);
    });

    it('rejects invalid names', () => {
        expect(() => new Header('Bad Name')).toThrow(HttpHeaderInvalidNameException);
        expect(() => new Header('Valid').withName('Bad Name')).toThrow(HttpHeaderInvalidNameException);
    });

    it('parses a header from a raw "name: a, b" string', () => {
        const header = Header.fromValue('Accept: text/html, application/json');

        expect(header.getName()).toBe('Accept');
        expect(header.getValues()).toStrictEqual(['text/html', 'application/json']);
    });

    it('parses a header with no colon as a name with a single empty value', () => {
        const header = Header.fromValue('X-Custom');

        expect(header.getName()).toBe('X-Custom');
        expect(header.getValues()).toStrictEqual(['']);
    });

    it('manages name and values immutably', () => {
        const header = new Header('X-Test', 'a');

        expect(header.withName('X-Other').getName()).toBe('X-Other');
        expect(header.withValues('b').getValues()).toStrictEqual(['b']);
        expect(header.withAddedValues('b', 'c').getValues()).toStrictEqual(['a', 'b', 'c']);
    });

    it('renders a header line, skipping empty values', () => {
        const header = new Header('Accept', 'text/html', '', 'application/json');

        // getHeaderLine() is the values only; toString() prefixes the header name.
        expect(header.getHeaderLine()).toBe('text/html, application/json');
        expect(header.toString()).toBe('Accept: text/html, application/json');
    });

    it('returns an empty string when stringifying a header with no values', () => {
        expect(new Header('Accept').toString()).toBe('');
    });

    it('passes value objects through and stringifies them in the header line', () => {
        // Only toString() is exercised here — the header stores the value object as-is and calls
        // it when building the header line.
        const value = { toString: (): string => 'application/json' } as unknown as ValueContract;
        const header = new Header('Accept', value);

        expect(header.getValues()).toStrictEqual([value]);
        expect(header.getHeaderLine()).toBe('application/json');
    });

    it.for(VectorLoaderFixture.provide('http.message.header.header.from-value'))(
        'from-value: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) => {
                const header = Header.fromValue(String(input));

                return {
                    name: header.getName(),
                    normalizedName: header.getNormalizedName(),
                    values: header.getValues().map(String),
                    headerLine: header.getHeaderLine(),
                    string: header.toString(),
                };
            });
        },
    );
});
