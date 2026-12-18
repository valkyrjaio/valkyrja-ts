/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HeaderName } from '../../../../../../src/Valkyrja/Http/Message/Constant/HeaderName.ts';
import { Referer } from '../../../../../../src/Valkyrja/Http/Message/Header/Referer.ts';
import { Component } from '../../../../../../src/Valkyrja/Http/Message/Header/Value/Component/Component.ts';
import { Value } from '../../../../../../src/Valkyrja/Http/Message/Header/Value/Value.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

/**
 * Build a header value from a vector value: a string, or a value object that lists its components.
 */
function vectorHeaderValue(value: unknown): Value | string {
    if (typeof value !== 'object' || value === null) {
        return String(value);
    }

    const components = (value as { components: unknown[] }).components.map((component: unknown) =>
        typeof component === 'object' && component !== null
            ? new Component((component as { token: string }).token, (component as { text?: string }).text ?? '')
            : String(component),
    );

    return new Value(...components);
}

describe('Referer', () => {
    it('uses the referer header name and carries its value', () => {
        const header = new Referer('https://example.com');

        expect(header.getName()).toBe(HeaderName.REFERER);
        expect(header.getValues()).toStrictEqual(['https://example.com']);
    });

    it.for(VectorLoaderFixture.provide('http.message.header.referer.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) => {
                const header = new Referer(...(input as { values: unknown[] }).values.map(vectorHeaderValue));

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
