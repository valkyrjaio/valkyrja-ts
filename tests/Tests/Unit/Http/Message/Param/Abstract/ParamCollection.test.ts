/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, it } from 'vitest';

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
    it.for(VectorLoaderFixture.provide('http.message.param.param-collection.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) =>
                project(new ConcreteParamCollection(input as Record<string, unknown>)),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.param.param-collection.from-array'))(
        'from-array: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, () =>
                VectorAssertFixture.unsupported('TS has no ParamCollection.fromArray'),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.param.param-collection.get-all-except'))(
        'get-all-except: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) => {
                const { params, keys } = input as { params: Record<string, unknown>; keys: string[] };

                return projectMap(new ConcreteParamCollection(params).getAllExcept(...keys));
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.param.param-collection.get-only'))(
        'get-only: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) => {
                const { params, keys } = input as { params: Record<string, unknown>; keys: string[] };

                return projectMap(new ConcreteParamCollection(params).getOnly(...keys));
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.param.param-collection.has'))(
        'has: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) => {
                const { params, key } = input as { params: Record<string, unknown>; key: string };

                return new ConcreteParamCollection(params).has(key);
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.param.param-collection.with-added'))(
        'with-added: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) => {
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
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) => {
                const { params, with: replacement } = input as {
                    params: Record<string, unknown>;
                    with: Record<string, unknown>;
                };

                return project(new ConcreteParamCollection(params).with(replacement));
            });
        },
    );
});
