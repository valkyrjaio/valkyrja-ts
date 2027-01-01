/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it, vi } from 'vitest';

import { SameSite } from '../../../../../../../src/Valkyrja/Http/Message/Enum/SameSite.ts';
import { Cookie } from '../../../../../../../src/Valkyrja/Http/Message/Header/Value/Cookie.ts';
import { HttpHeaderInvalidValueException } from '../../../../../../../src/Valkyrja/Http/Message/Header/Throwable/Exception/HttpHeaderInvalidValueException.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

interface CookieVectorInput {
    readonly now: number;
    readonly cookie: {
        readonly name: string;
        readonly value?: string;
        readonly expire?: number;
        readonly path?: string;
        readonly domain?: string;
        readonly secure?: boolean;
        readonly httpOnly?: boolean;
        readonly raw?: boolean;
        readonly sameSite?: string;
    };
}

/**
 * Build the cookie of a vector input with the clock frozen at the input's `now`, and project it.
 */
function withFrozenVectorTime(input: unknown, project: (cookie: Cookie) => unknown): unknown {
    const { now, cookie } = input as CookieVectorInput;

    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(now * 1000);

    try {
        return project(
            new Cookie(
                cookie.name,
                cookie.value,
                cookie.expire,
                cookie.path,
                cookie.domain,
                cookie.secure,
                cookie.httpOnly,
                cookie.raw,
                cookie.sameSite === undefined
                    ? undefined
                    : VectorAssertFixture.getNamedValue(SameSite, cookie.sameSite.toUpperCase()),
            ),
        );
    } finally {
        vi.useRealTimers();
    }
}

describe('Cookie', () => {
    it('exposes its defaults', () => {
        const cookie = new Cookie('session', 'abc');

        expect(cookie.getName()).toBe('session');
        expect(cookie.getValue()).toBe('abc');
        expect(cookie.getExpire()).toBe(0);
        expect(cookie.getPath()).toBe('/');
        expect(cookie.getDomain()).toBe('');
        expect(cookie.isSecure()).toBe(false);
        expect(cookie.isHttpOnly()).toBe(true);
        expect(cookie.isRaw()).toBe(false);
        expect(cookie.getSameSite()).toBe(SameSite.LAX);
        expect(cookie.getMaxAge()).toBe(0);
    });

    it('manages every attribute immutably', () => {
        const cookie = new Cookie('session');

        expect(cookie.withName('id').getName()).toBe('id');
        expect(cookie.withValue('v').getValue()).toBe('v');
        expect(cookie.withExpire(123).getExpire()).toBe(123);
        expect(cookie.withPath('/app').getPath()).toBe('/app');
        expect(cookie.withDomain('example.com').getDomain()).toBe('example.com');
        expect(cookie.withSecure(true).isSecure()).toBe(true);
        expect(cookie.withHttpOnly(false).isHttpOnly()).toBe(false);
        expect(cookie.withRaw(true).isRaw()).toBe(true);
        expect(cookie.withSameSite(SameSite.STRICT).getSameSite()).toBe(SameSite.STRICT);
    });

    it('computes a positive max age for a future expiry', () => {
        const future = Math.floor(Date.now() / 1000) + 1000;

        expect(new Cookie('s', 'v').withExpire(future).getMaxAge()).toBeGreaterThan(0);
    });

    it('renders a minimal cookie string', () => {
        expect(new Cookie('session', 'abc').toString()).toBe('session=abc; path=/; httponly; samesite=lax');
    });

    it('renders all attributes when set', () => {
        const cookie = new Cookie('session', 'abc')
            .withExpire(Math.floor(Date.now() / 1000) + 1000)
            .withDomain('example.com')
            .withSecure(true);

        const string = cookie.toString();

        expect(string).toContain('expires=');
        expect(string).toContain('max-age=');
        expect(string).toContain('domain=example.com');
        expect(string).toContain('secure');
        expect(string).toContain('httponly');
    });

    it('writes an empty path with no value', () => {
        expect(new Cookie('session', 'abc').withPath(' ').toString()).toBe('session=abc; path; httponly; samesite=lax');
    });

    it.each([
        new Cookie('session', 'abc').withPath('/\u20ac'),
        new Cookie('session', 'abc').withDomain('\u20ac.example'),
    ])('rejects a character that a header value does not allow', (cookie) => {
        expect(() => cookie.toString()).toThrow(HttpHeaderInvalidValueException);
    });

    it('removes a line break from the path and the domain', () => {
        const cookie = new Cookie('session', 'abc').withPath('/a\r\nX-Path: 1').withDomain('b\r\nX-Domain: 1');

        expect(cookie.toString()).toBe('session=abc; path=/aX-Path: 1; domain=bX-Domain: 1; httponly; samesite=lax');
    });

    it('omits the max age of a cookie that expired', () => {
        const string = new Cookie('session', 'abc').withExpire(10).toString();

        expect(string).toBe(
            'session=abc; expires=Thu, 01 Jan 1970 00:00:10 GMT; path=/; httponly; samesite=lax',
        );
    });

    it('omits the max age of a deleted cookie that had time left', () => {
        const future = Math.floor(Date.now() / 1000) + 1000;

        expect(new Cookie('session', 'abc').withExpire(future).delete().toString()).not.toContain('max-age=');
    });

    it('renders a deletion cookie with a past expiry', () => {
        const string = new Cookie('session', 'abc').delete().toString();

        expect(string).toContain('session=delete');
        expect(string).toContain('expires=');
        expect(string).not.toContain('max-age=');
    });

    it('omits the httponly flag when the cookie is not http-only', () => {
        expect(new Cookie('session', 'abc').withHttpOnly(false).toString()).not.toContain('httponly');
    });

    it.for(VectorLoaderFixture.provide('http.message.header.value.cookie.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                withFrozenVectorTime(input, (cookie) => ({
                    name: cookie.getName(),
                    value: cookie.getValue(),
                    expire: cookie.getExpire(),
                    path: cookie.getPath(),
                    domain: cookie.getDomain(),
                    secure: cookie.isSecure(),
                    httpOnly: cookie.isHttpOnly(),
                    raw: cookie.isRaw(),
                    sameSite: cookie.getSameSite(),
                    maxAge: cookie.getMaxAge(),
                })),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.value.cookie.delete'))(
        'delete: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                withFrozenVectorTime(input, (cookie) => cookie.delete().toString()),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.value.cookie.get-max-age'))(
        'get-max-age: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                withFrozenVectorTime(input, (cookie) => cookie.getMaxAge()),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.value.cookie.to-string'))(
        'to-string: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                withFrozenVectorTime(input, (cookie) => cookie.toString()),
            );
        },
    );
});
