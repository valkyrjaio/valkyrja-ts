/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HttpHeaderInvalidValueException } from '../../../../../../../../src/Valkyrja/Http/Message/Header/Throwable/Exception/HttpHeaderInvalidValueException.ts';
import { Component } from '../../../../../../../../src/Valkyrja/Http/Message/Header/Value/Component/Component.ts';
import { VectorAssertFixture } from '../../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

interface ComponentVectorInput {
    readonly token: string;
    readonly text?: string;
    readonly withToken?: string;
    readonly withText?: string;
}

/**
 * Build a component from the token and the text of a vector input.
 */
function vectorComponent(input: unknown): Component {
    const vector = input as ComponentVectorInput;

    return new Component(vector.token, vector.text);
}

/**
 * Project a component to the fields that the vector names.
 */
function projectComponent(component: Component): Record<string, unknown> {
    return { token: component.getToken(), text: component.getText(), string: component.toString() };
}

describe('Component', () => {
    it('trims the token and text', () => {
        const component = new Component('  token  ', '  text  ');

        expect(component.getToken()).toBe('token');
        expect(component.getText()).toBe('text');
        expect(component.toString()).toBe('token=text');
    });

    it('renders just the token when there is no text', () => {
        expect(new Component('flag').toString()).toBe('flag');
    });

    it('parses a token=text component', () => {
        const component = Component.fromValue('key=value=extra');

        expect(component.getToken()).toBe('key');
        expect(component.getText()).toBe('value=extra');
    });

    it('parses a bare token component', () => {
        expect(Component.fromValue('flag').getToken()).toBe('flag');
    });

    it('removes a line break from the token and the text', () => {
        const component = new Component('\r\n to\nken', ' te\r\n xt\n');

        expect(component.getToken()).toBe('token');
        expect(component.getText()).toBe('te xt');
        expect(component.withToken('a\nb ').getToken()).toBe('ab');
        expect(component.withText('c\r\nd ').getText()).toBe('cd');
    });

    it('rejects a token or a text that no header can hold', () => {
        expect(() => new Component('\u0100')).toThrow(HttpHeaderInvalidValueException);
        expect(() => new Component('token', '\u0100')).toThrow(HttpHeaderInvalidValueException);
    });

    it('updates the token and text immutably', () => {
        const component = new Component('a', 'b');

        expect(component.withToken('c').getToken()).toBe('c');
        expect(component.withText('d').getText()).toBe('d');
        expect(component.getToken()).toBe('a');
    });

    it.for(VectorLoaderFixture.provide('http.message.header.value.component.component.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                projectComponent(vectorComponent(input)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.value.component.component.from-value'))(
        'from-value: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                projectComponent(Component.fromValue(String(input))),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.value.component.component.with-text'))(
        'with-text: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                projectComponent(vectorComponent(input).withText(String((input as ComponentVectorInput).withText))),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.value.component.component.with-token'))(
        'with-token: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                projectComponent(vectorComponent(input).withToken(String((input as ComponentVectorInput).withToken))),
            );
        },
    );
});
