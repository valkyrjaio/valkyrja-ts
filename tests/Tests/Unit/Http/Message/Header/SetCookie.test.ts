/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HeaderName } from '../../../../../../src/Valkyrja/Http/Message/Constant/HeaderName.ts';
import { SetCookie } from '../../../../../../src/Valkyrja/Http/Message/Header/SetCookie.ts';
import { Cookie } from '../../../../../../src/Valkyrja/Http/Message/Header/Value/Cookie.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('SetCookie', () => {
    it('uses the set-cookie header name and carries cookies', () => {
        const header = new SetCookie(new Cookie('session', 'abc'));

        expect(header.getName()).toBe(HeaderName.SET_COOKIE);
        expect(header.getValues()).toHaveLength(1);
    });

    it.for(VectorLoaderFixture.provide('http.message.header.set-cookie.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) => {
                const cookies = (input as { cookies: Array<{ name: string; value?: string }> }).cookies.map(
                    (cookie) => new Cookie(cookie.name, cookie.value),
                );
                const header = new SetCookie(...cookies);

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
