/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HeaderCollection } from '../../../../../../../src/Valkyrja/Http/Message/Header/Collection/HeaderCollection.ts';
import { Header } from '../../../../../../../src/Valkyrja/Http/Message/Header/Header.ts';
import { HttpHeaderInvalidHeaderNameException } from '../../../../../../../src/Valkyrja/Http/Message/Header/Throwable/Exception/HttpHeaderInvalidHeaderNameException.ts';
import { HttpHeaderInvalidHeaderParamException } from '../../../../../../../src/Valkyrja/Http/Message/Header/Throwable/Exception/HttpHeaderInvalidHeaderParamException.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { HeaderContract } from '../../../../../../../src/Valkyrja/Http/Message/Header/Contract/HeaderContract.ts';

const accept = new Header('Accept', 'text/html');
const contentType = new Header('Content-Type', 'application/json');

interface HeaderVector {
    readonly name: string;
    readonly values: string[];
}

interface HeaderCollectionVectorInput {
    readonly headers: HeaderVector[];
    readonly name?: string;
    readonly names?: string[];
    readonly header?: HeaderVector;
    readonly withHeaders?: HeaderVector[];
    readonly withAddedHeaders?: HeaderVector[];
}

/**
 * Build a header from a vector header.
 */
function vectorHeader(header: HeaderVector): Header {
    return new Header(header.name, ...header.values);
}

/**
 * Build a collection from the headers of a vector input.
 */
function vectorCollection(input: unknown): HeaderCollection {
    return new HeaderCollection(...(input as HeaderCollectionVectorInput).headers.map(vectorHeader));
}

/**
 * Project each header of a map to the fields that the vector names.
 */
function projectHeaders(headers: Record<string, HeaderContract>): Record<string, unknown> {
    return Object.fromEntries(
        Object.entries(headers).map(([key, header]) => [
            key,
            { name: header.getName(), headerLine: header.getHeaderLine() },
        ]),
    );
}

describe('HeaderCollection', () => {
    it('looks up headers case-insensitively', () => {
        const collection = new HeaderCollection(accept, contentType);

        expect(collection.has('accept')).toBe(true);
        expect(collection.has('Missing')).toBe(false);
        expect(collection.get('ACCEPT')).toBe(accept);
        expect(() => collection.get('Missing')).toThrow(
            new HttpHeaderInvalidHeaderNameException('Header Missing does not exist'),
        );
    });

    it('returns a header line, or empty for a missing header', () => {
        const collection = new HeaderCollection(accept);

        expect(collection.getHeaderLine('Accept')).toBe('text/html');
        expect(collection.getHeaderLine('Missing')).toBe('');
    });

    it('filters headers with getAll, getOnly, and getAllExcept', () => {
        const collection = new HeaderCollection(accept, contentType);

        expect(Object.keys(collection.getAll())).toHaveLength(2);
        expect(Object.keys(collection.getOnly('Accept'))).toStrictEqual(['accept']);
        expect(Object.keys(collection.getAllExcept('Accept'))).toStrictEqual(['content-type']);
    });

    it('builds a collection from an array, rejecting non-headers', () => {
        expect(HeaderCollection.fromArray({ a: accept }).has('Accept')).toBe(true);
        expect(() => HeaderCollection.fromArray({ a: 'nope' })).toThrow(HttpHeaderInvalidHeaderParamException);
        expect(() => HeaderCollection.fromArray({ a: null })).toThrow(HttpHeaderInvalidHeaderParamException);
    });

    it('adds and removes headers immutably', () => {
        const collection = new HeaderCollection(accept);

        expect(collection.withHeader(contentType).has('Content-Type')).toBe(true);
        expect(collection.has('Content-Type')).toBe(false);
        expect(collection.withoutHeader('Accept').has('Accept')).toBe(false);
        expect(collection.withoutHeaders('ACCEPT').has('Accept')).toBe(false);
        expect(collection.has('Accept')).toBe(true);
        expect(collection.withHeaders(contentType).has('Accept')).toBe(false);
        expect(collection.withAddedHeaders(contentType).has('Accept')).toBe(true);
    });

    it('merges values into an existing header when adding, and appends a new one as-is', () => {
        const collection = new HeaderCollection(accept);

        // A header whose name is already present merges its values into the existing header.
        const merged = collection.withAddedHeaders(new Header('ACCEPT', 'application/json'));

        expect(merged.getHeaderLine('Accept')).toBe('text/html, application/json');
        expect(merged.get('Accept').getValues()).toStrictEqual(['text/html', 'application/json']);

        // A header whose name is absent is stored as-is.
        expect(merged.has('Content-Type')).toBe(false);
        expect(collection.withAddedHeaders(contentType).getHeaderLine('Content-Type')).toBe('application/json');

        // The original collection is untouched.
        expect(collection.getHeaderLine('Accept')).toBe('text/html');
    });

    it('keeps every value of a repeatedly added header', () => {
        const collection = new HeaderCollection().withAddedHeaders(
            new Header('Set-Cookie', 'sid=abc'),
            new Header('Set-Cookie', 'theme=dark'),
        );

        expect(collection.get('Set-Cookie').getValues()).toStrictEqual(['sid=abc', 'theme=dark']);
    });

    it.for(VectorLoaderFixture.provide('http.message.header.collection.header-collection.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                projectHeaders(vectorCollection(input).getAll()),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.collection.header-collection.from-array'))(
        'from-array: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const data = Object.fromEntries(
                    Object.entries(input as Record<string, unknown>).map(([key, param]) => [
                        key,
                        typeof param === 'object' && param !== null && 'header' in param
                            ? vectorHeader((param as { header: HeaderVector }).header)
                            : param,
                    ]),
                );

                return projectHeaders(HeaderCollection.fromArray(data).getAll());
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.collection.header-collection.get-all-except'))(
        'get-all-except: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                projectHeaders(
                    vectorCollection(input).getAllExcept(...((input as HeaderCollectionVectorInput).names ?? [])),
                ),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.collection.header-collection.get-header-line'))(
        'get-header-line: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                vectorCollection(input).getHeaderLine(String((input as HeaderCollectionVectorInput).name)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.collection.header-collection.get-only'))(
        'get-only: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                projectHeaders(
                    vectorCollection(input).getOnly(...((input as HeaderCollectionVectorInput).names ?? [])),
                ),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.collection.header-collection.get'))(
        'get: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const header = vectorCollection(input).get(String((input as HeaderCollectionVectorInput).name));

                return { name: header.getName(), headerLine: header.getHeaderLine() };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.collection.header-collection.has'))(
        'has: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                vectorCollection(input).has(String((input as HeaderCollectionVectorInput).name)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.collection.header-collection.with-added-headers'))(
        'with-added-headers: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                projectHeaders(
                    vectorCollection(input)
                        .withAddedHeaders(
                            ...((input as HeaderCollectionVectorInput).withAddedHeaders ?? []).map(vectorHeader),
                        )
                        .getAll(),
                ),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.collection.header-collection.with-header'))(
        'with-header: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const header = (input as HeaderCollectionVectorInput).header as HeaderVector;

                return projectHeaders(vectorCollection(input).withHeader(vectorHeader(header)).getAll());
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.collection.header-collection.with-headers'))(
        'with-headers: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                projectHeaders(
                    vectorCollection(input)
                        .withHeaders(...((input as HeaderCollectionVectorInput).withHeaders ?? []).map(vectorHeader))
                        .getAll(),
                ),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.collection.header-collection.without-header'))(
        'without-header: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                projectHeaders(
                    vectorCollection(input)
                        .withoutHeader(String((input as HeaderCollectionVectorInput).name))
                        .getAll(),
                ),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.header.collection.header-collection.without-headers'))(
        'without-headers: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                projectHeaders(
                    vectorCollection(input)
                        .withoutHeaders(...((input as HeaderCollectionVectorInput).names ?? []))
                        .getAll(),
                ),
            );
        },
    );
});
