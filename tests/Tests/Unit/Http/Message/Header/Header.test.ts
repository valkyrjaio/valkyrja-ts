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
import { HttpHeaderInvalidValueException } from '../../../../../../src/Valkyrja/Http/Message/Header/Throwable/Exception/HttpHeaderInvalidValueException.ts';
import { Component } from '../../../../../../src/Valkyrja/Http/Message/Header/Value/Component/Component.ts';
import { Value } from '../../../../../../src/Valkyrja/Http/Message/Header/Value/Value.ts';

import type { HeaderContract } from '../../../../../../src/Valkyrja/Http/Message/Header/Contract/HeaderContract.ts';
import type { ValueContract } from '../../../../../../src/Valkyrja/Http/Message/Header/Value/Contract/ValueContract.ts';

interface HeaderVectorInput {
    readonly name: string;
    readonly values: unknown[];
    readonly withAddedValues?: unknown[];
    readonly withName?: string;
    readonly withValues?: unknown[];
}

/**
 * Build a header value from a vector value: a string, or a value object that lists its components.
 */
function vectorHeaderValue(value: unknown): Value | string {
    if (typeof value !== 'object' || value === null) {
        return String(value);
    }

    const components = (value as { components: unknown[] }).components.map((component) =>
        typeof component === 'object' && component !== null
            ? new Component((component as { token: string }).token, (component as { text?: string }).text ?? '')
            : String(component),
    );

    return new Value(...components);
}

/**
 * Build a header from the name and the values of a vector input.
 */
function vectorHeader(input: HeaderVectorInput): Header {
    return new Header(input.name, ...input.values.map(vectorHeaderValue));
}

/**
 * Project a header to the fields that the vector names.
 */
function projectHeader(header: HeaderContract): Record<string, unknown> {
    return {
        name: header.getName(),
        normalizedName: header.getNormalizedName(),
        values: header.getValues().map(String),
        headerLine: header.getHeaderLine(),
        string: header.toString(),
    };
}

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

    it('rejects a value with a character no header can hold', () => {
        expect(() => new Header('X-Custom', '\u0100')).toThrow(HttpHeaderInvalidValueException);
        expect(() => new Header('X-Custom').withValues('\u0100')).toThrow(HttpHeaderInvalidValueException);
        expect(() => new Header('X-Custom').withAddedValues('\u0100')).toThrow(HttpHeaderInvalidValueException);
    });

    it('parses a header from a raw "name: a, b" string', () => {
        const header = Header.fromValue('Accept: text/html, application/json');

        expect(header.getName()).toBe('Accept');
        expect(header.getValues()).toStrictEqual(['text/html', 'application/json']);
    });

    it.each(['Host : example.com', ' Host: example.com', 'Host\t: example.com'])(
        'rejects whitespace around the name of %j',
        (value) => {
            expect(() => Header.fromValue(value)).toThrow(HttpHeaderInvalidNameException);
        },
    );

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
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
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

    it.for(VectorLoaderFixture.provide('http.message.header.header.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                projectHeader(vectorHeader(input as HeaderVectorInput)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.header.with-added-values'))(
        'with-added-values: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vector = input as HeaderVectorInput;

                return projectHeader(
                    vectorHeader(vector).withAddedValues(...(vector.withAddedValues ?? []).map(vectorHeaderValue)),
                );
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.header.with-name'))(
        'with-name: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vector = input as HeaderVectorInput;

                return projectHeader(vectorHeader(vector).withName(String(vector.withName)));
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.header.with-values'))(
        'with-values: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vector = input as HeaderVectorInput;

                return projectHeader(
                    vectorHeader(vector).withValues(...(vector.withValues ?? []).map(vectorHeaderValue)),
                );
            });
        },
    );
});
