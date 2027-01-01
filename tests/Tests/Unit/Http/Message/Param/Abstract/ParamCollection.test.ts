/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ParamCollection } from '../../../../../../../src/Valkyrja/Http/Message/Param/Abstract/ParamCollection.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

// The abstract class takes a concrete subclass that adds nothing, so each case runs the abstract behavior.
const ConcreteParamCollection = class extends ParamCollection {};

/**
 * Project a value to neutral data: a collection becomes its getAll map, projected recursively.
 */
const project = (value: unknown): unknown => {
    if (value instanceof ParamCollection) {
        return projectMap(value.getAll());
    }

    return value ?? null;
};

/**
 * Project each value of a map to neutral data.
 */
const projectMap = (map: Record<string, unknown>): Record<string, unknown> =>
    Object.fromEntries(Object.entries(map).map(([key, value]): [string, unknown] => [key, project(value)]));

describe('ParamCollection', () => {
    it('gives every value of a name', () => {
        const collection = ConcreteParamCollection.fromArray({
            list: ['a', { id: 1 }],
            empty: [],
            map: { 0: 1 },
            emptyMap: {},
            text: 'a',
            nothing: null,
        });
        const list = collection.getValues('list');

        expect(list).toHaveLength(2);
        expect(list[0]).toBe('a');
        expect(list[1]).toBeInstanceOf(ConcreteParamCollection);
        expect(collection.getValues('empty')).toStrictEqual([]);
        expect(collection.getValues('map')).toStrictEqual([collection.get('map')]);
        expect(collection.getValues('emptyMap')).toStrictEqual([collection.get('emptyMap')]);
        expect(collection.getValues('text')).toStrictEqual(['a']);
        expect(collection.getValues('nothing')).toStrictEqual([null]);
        expect(collection.getValues('missing')).toStrictEqual([]);
    });

    it('takes a replaced array for a map', () => {
        const collection = ConcreteParamCollection.fromArray({ list: ['a'] });
        const replaced = (collection.get('list') as ParamCollection).with({ name: 'a' });

        expect(collection.with({ list: replaced }).getValues('list')).toStrictEqual([replaced]);
    });

    it('takes an array with an added name for a map, and with an added position for an array', () => {
        const collection = ConcreteParamCollection.fromArray({ list: ['a'] });
        const list = collection.get('list') as ParamCollection;
        const named = list.withAdded({ name: 'b' });

        expect(collection.with({ list: named }).getValues('list')).toStrictEqual([named]);
        expect(collection.with({ list: list.withAdded({ 1: 'b' }) }).getValues('list')).toStrictEqual(['a', 'b']);
    });

    it('filters a name of an object member as a plain name', () => {
        const data = JSON.parse('{"__proto__":1,"id":2}') as Record<string, unknown>;
        const collection = new ConcreteParamCollection(data);

        expect(Object.entries(collection.getOnly('__proto__'))).toStrictEqual([['__proto__', 1]]);
        expect(Object.entries(collection.getAllExcept('id'))).toStrictEqual([['__proto__', 1]]);
    });

    it('holds no name that the data does not hold', () => {
        const collection = new ConcreteParamCollection();

        expect(collection.has('constructor')).toBe(false);
        expect(collection.get('constructor')).toBeUndefined();
    });

    it.for(VectorLoaderFixture.provide('http.message.param.param-collection.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                project(new ConcreteParamCollection(input as Record<string, unknown>)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.param.param-collection.from-array'))(
        'from-array: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                project(ConcreteParamCollection.fromArray(input as Record<string, unknown>)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.param.param-collection.get-all-except'))(
        'get-all-except: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { params, keys } = input as { params: Record<string, unknown>; keys: string[] };

                return projectMap(new ConcreteParamCollection(params).getAllExcept(...keys));
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.param.param-collection.get-only'))(
        'get-only: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { params, keys } = input as { params: Record<string, unknown>; keys: string[] };

                return projectMap(new ConcreteParamCollection(params).getOnly(...keys));
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.param.param-collection.has'))(
        'has: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { params, key } = input as { params: Record<string, unknown>; key: string };

                return new ConcreteParamCollection(params).has(key);
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.param.param-collection.with-added'))(
        'with-added: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { params, withAdded } = input as {
                    params: Record<string, unknown>;
                    withAdded: Record<string, unknown>;
                };

                return project(new ConcreteParamCollection(params).withAdded(withAdded));
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.param.param-collection.with'))(
        'with: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { params, with: replacement } = input as {
                    params: Record<string, unknown>;
                    with: Record<string, unknown>;
                };

                return project(new ConcreteParamCollection(params).with(replacement));
            });
        },
    );
});
