/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ParsedBodyParamCollection } from '../../../../../../src/Valkyrja/Http/Message/Param/ParsedBodyParamCollection.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('ParsedBodyParamCollection', () => {
    it('defaults to an empty collection and stores parameters', () => {
        expect(new ParsedBodyParamCollection().getAll()).toStrictEqual({});
        expect(new ParsedBodyParamCollection({ a: ['1'] }).get('a')).toBe('1');
    });

    it.for(VectorLoaderFixture.provide('http.message.param.parsed-body-param-collection.get'))(
        'get: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { params, key } = input as { params: Record<string, string[]>; key: string };

                return new ParsedBodyParamCollection(params).get(key) ?? null;
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.param.parsed-body-param-collection.get-values'))(
        'get-values: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { params, key } = input as { params: Record<string, string[]>; key: string };

                return new ParsedBodyParamCollection(params).getValues(key);
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.param.parsed-body-param-collection.get-only'))(
        'get-only: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { params, keys } = input as { params: Record<string, string[]>; keys: string[] };

                return new ParsedBodyParamCollection(params).getOnly(...keys);
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.param.parsed-body-param-collection.get-all-except'))(
        'get-all-except: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { params, keys } = input as { params: Record<string, string[]>; keys: string[] };

                return new ParsedBodyParamCollection(params).getAllExcept(...keys);
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.param.parsed-body-param-collection.with'))(
        'with: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { params, replacement } = input as {
                    params: Record<string, string[]>;
                    replacement: Record<string, string[]>;
                };
                const collection = new ParsedBodyParamCollection(params);
                const result = collection.with(replacement);

                return { result: result.getAll(), original: collection.getAll() };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.param.parsed-body-param-collection.with-added'))(
        'with-added: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { params, added } = input as {
                    params: Record<string, string[]>;
                    added: Record<string, string[]>;
                };
                const collection = new ParsedBodyParamCollection(params);
                const result = collection.withAdded(added);

                return { result: result.getAll(), original: collection.getAll() };
            });
        },
    );
});
