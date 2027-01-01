/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HttpHeaderInvalidValueException } from '../../../../../../../src/Valkyrja/Http/Message/Header/Throwable/Exception/HttpHeaderInvalidValueException.ts';
import { Component } from '../../../../../../../src/Valkyrja/Http/Message/Header/Value/Component/Component.ts';
import { Value } from '../../../../../../../src/Valkyrja/Http/Message/Header/Value/Value.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

interface ValueVectorInput {
    readonly components: unknown[];
    readonly withComponents?: unknown[];
    readonly withAddedComponents?: unknown[];
}

/**
 * Build a component from a vector component: a string, or an object with a token and a text.
 */
function vectorComponent(component: unknown): Component | string {
    if (typeof component !== 'object' || component === null) {
        return String(component);
    }

    const { token, text } = component as { token: string; text?: string };

    return new Component(token, text);
}

/**
 * Project a value to the fields that the vector names.
 */
function projectValue(value: Value): Record<string, unknown> {
    return { components: value.getComponents().map(String), string: value.toString() };
}

describe('Value', () => {
    it('filters out empty components and renders them joined by "; "', () => {
        const value = new Value('text/html', '', 'charset=utf-8');

        expect(value.getComponents()).toStrictEqual(['text/html', 'charset=utf-8']);
        expect(value.toString()).toBe('text/html; charset=utf-8');
    });

    it('parses a value with semicolon-separated components', () => {
        const value = Value.fromValue('text/html; charset=utf-8');

        expect(value.getComponents()).toStrictEqual(['text/html', 'charset=utf-8']);
    });

    it('parses a single-component value', () => {
        expect(Value.fromValue('text/html').getComponents()).toStrictEqual(['text/html']);
    });

    it('manages components immutably', () => {
        const value = new Value('a');

        expect(value.withComponents('b').getComponents()).toStrictEqual(['b']);
        expect(value.withAddedComponents('b', 'c').getComponents()).toStrictEqual(['a', 'b', 'c']);
    });

    it('removes a line break from every string component', () => {
        const value = new Value('a\r\nX-Injected: 1', '\n');

        expect(value.getComponents()).toStrictEqual(['aX-Injected: 1']);
        expect(value.withComponents('b\r\n c').getComponents()).toStrictEqual(['b c']);
        expect(value.withAddedComponents('d\ne').getComponents()).toStrictEqual(['aX-Injected: 1', 'de']);
    });

    it('rejects a string component that no header can hold', () => {
        expect(() => new Value('\u0100')).toThrow(HttpHeaderInvalidValueException);
    });

    it('stringifies component objects', () => {
        const value = new Value(new Component('charset', 'utf-8'));

        expect(value.toString()).toBe('charset=utf-8');
    });

    it.for(VectorLoaderFixture.provide('http.message.header.value.value.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                projectValue(new Value(...(input as unknown[]).map(vectorComponent))),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.value.value.from-value'))(
        'from-value: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                projectValue(Value.fromValue(String(input))),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.value.value.to-string'))(
        'to-string: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                new Value(...(input as unknown[]).map(vectorComponent)).toString(),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.value.value.with-added-components'))(
        'with-added-components: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vector = input as ValueVectorInput;
                const value = new Value(...vector.components.map(vectorComponent));

                return projectValue(
                    value.withAddedComponents(...(vector.withAddedComponents ?? []).map(vectorComponent)),
                );
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.value.value.with-components'))(
        'with-components: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vector = input as ValueVectorInput;
                const value = new Value(...vector.components.map(vectorComponent));

                return projectValue(value.withComponents(...(vector.withComponents ?? []).map(vectorComponent)));
            });
        },
    );
});
