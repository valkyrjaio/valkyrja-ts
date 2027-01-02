/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { CookieFactory } from '../../../../../../../src/Valkyrja/Http/Message/Header/Factory/CookieFactory.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('CookieFactory', () => {
    it('parses a cookie header into a name/value map', () => {
        const cookies = CookieFactory.parseCookieHeader('session=abc; theme=dark');

        expect(cookies).toStrictEqual({ session: ['abc'], theme: ['dark'] });
    });

    it('url-decodes cookie values', () => {
        const cookies = CookieFactory.parseCookieHeader('redirect=%2Fhome');

        expect(cookies['redirect']).toStrictEqual(['/home']);
    });

    it.each([
        ['a=%; b=2', { a: ['%'], b: ['2'] }],
        ['a=%zz%41', { a: ['%zzA'] }],
        ['a=%FF', { a: ['\uFFFD'] }],
        ['a=caf%C3%A9', { a: ['café'] }],
    ])('reads the malformed or wide escapes of %j', (header, cookies) => {
        expect(CookieFactory.parseCookieHeader(header)).toStrictEqual(cookies);
    });

    it('reads each bare plus sign as a space, and an escaped one as a plus sign', () => {
        expect(CookieFactory.parseCookieHeader('name=Jane+A+Doe; sum=1%2B1')).toStrictEqual({
            name: ['Jane A Doe'],
            sum: ['1+1'],
        });
    });

    it.each([
        ['that never closes', 'a="b'],
        ['that never opens', 'a=b"'],
    ])('skips a cookie with a quote %s', (_, pair) => {
        expect(CookieFactory.parseCookieHeader(`${pair}; c="d"`)).toStrictEqual({ c: ['d'] });
    });

    it('skips a cookie that ends with a character no value can hold', () => {
        expect(CookieFactory.parseCookieHeader('a=b; c=d,')).toStrictEqual({ a: ['b'] });
    });

    it('converts a cookie map back into a header string', () => {
        expect(CookieFactory.convertCookieArrayToHeaderString({ session: 'abc', theme: 'dark' })).toBe(
            'session=abc; theme=dark',
        );
    });

    it('combines a key and value', () => {
        expect(CookieFactory.combineKeyAndValue('a', 'b')).toBe('a=b');
    });

    it.for(VectorLoaderFixture.provide('http.message.header.factory.cookie-factory.combine-key-and-value'))(
        'combine-key-and-value: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { key, value } = input as { key: string; value: string };

                return CookieFactory.combineKeyAndValue(key, value);
            });
        },
    );

    it.for(
        VectorLoaderFixture.provide('http.message.header.factory.cookie-factory.convert-cookie-array-to-header-string'),
    )('convert-cookie-array-to-header-string: $id', async (vectorCase, context) => {
        await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
            CookieFactory.convertCookieArrayToHeaderString(input as Record<string, string>),
        );
    });

    it.for(VectorLoaderFixture.provide('http.message.header.factory.cookie-factory.parse-cookie-header'))(
        'parse-cookie-header: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                CookieFactory.parseCookieHeader(String(input)),
            );
        },
    );
});
