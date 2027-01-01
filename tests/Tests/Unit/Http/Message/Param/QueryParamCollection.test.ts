/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { QueryParamCollection } from '../../../../../../src/Valkyrja/Http/Message/Param/QueryParamCollection.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

describe('QueryParamCollection', () => {
    it('reads parameters', () => {
        const collection = new QueryParamCollection({ a: ['1'], b: ['2'] });

        expect(collection.has('a')).toBe(true);
        expect(collection.has('z')).toBe(false);
        expect(collection.get('a')).toBe('1');
        expect(collection.get('z')).toBeUndefined();
        expect(collection.getAll()).toStrictEqual({ a: ['1'], b: ['2'] });
    });

    it('filters parameters with getOnly and getAllExcept', () => {
        const collection = new QueryParamCollection({ a: ['1'], b: ['2'], c: ['3'] });

        expect(collection.getOnly('a', 'b')).toStrictEqual({ a: ['1'], b: ['2'] });
        expect(collection.getAllExcept('a')).toStrictEqual({ b: ['2'], c: ['3'] });
    });

    it('replaces and merges parameters immutably', () => {
        const collection = new QueryParamCollection({ a: ['1'] });

        expect(collection.with({ b: ['2'] }).getAll()).toStrictEqual({ b: ['2'] });
        expect(collection.withAdded({ b: ['2'] }).getAll()).toStrictEqual({ a: ['1'], b: ['2'] });
        expect(collection.getAll()).toStrictEqual({ a: ['1'] });
    });

    it('defaults to an empty collection', () => {
        expect(new QueryParamCollection().getAll()).toStrictEqual({});
    });

    it.for(VectorLoaderFixture.provide('http.message.param.query-param-collection.get'))(
        'get: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { params, key } = input as { params: Record<string, string[]>; key: string };

                return new QueryParamCollection(params).get(key) ?? null;
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.param.query-param-collection.get-values'))(
        'get-values: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { params, key } = input as { params: Record<string, string[]>; key: string };

                return new QueryParamCollection(params).getValues(key);
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.param.query-param-collection.get-only'))(
        'get-only: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { params, keys } = input as { params: Record<string, string[]>; keys: string[] };

                return new QueryParamCollection(params).getOnly(...keys);
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.param.query-param-collection.get-all-except'))(
        'get-all-except: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { params, keys } = input as { params: Record<string, string[]>; keys: string[] };

                return new QueryParamCollection(params).getAllExcept(...keys);
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.param.query-param-collection.with'))(
        'with: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { params, replacement } = input as {
                    params: Record<string, string[]>;
                    replacement: Record<string, string[]>;
                };
                const collection = new QueryParamCollection(params);
                const result = collection.with(replacement);

                return { result: result.getAll(), original: collection.getAll() };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.param.query-param-collection.with-added'))(
        'with-added: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { params, added } = input as {
                    params: Record<string, string[]>;
                    added: Record<string, string[]>;
                };
                const collection = new QueryParamCollection(params);
                const result = collection.withAdded(added);

                return { result: result.getAll(), original: collection.getAll() };
            });
        },
    );
});
