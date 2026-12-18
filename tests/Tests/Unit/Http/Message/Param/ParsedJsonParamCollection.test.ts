/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ParsedJsonParamCollection } from '../../../../../../src/Valkyrja/Http/Message/Param/ParsedJsonParamCollection.ts';
import { ParamCollection } from '../../../../../../src/Valkyrja/Http/Message/Param/Abstract/ParamCollection.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

/**
 * Project a value to neutral data: a collection becomes its getAll map, projected recursively.
 */
const project = (value: unknown): unknown => {
    if (value instanceof ParamCollection) {
        return Object.fromEntries(
            Object.entries(value.getAll()).map(([key, item]): [string, unknown] => [key, project(item)]),
        );
    }

    return value ?? null;
};

describe('ParsedJsonParamCollection', () => {
    it('defaults to an empty collection and stores parameters', () => {
        expect(new ParsedJsonParamCollection().getAll()).toStrictEqual({});
        expect(new ParsedJsonParamCollection({ a: 1 }).get('a')).toBe(1);
    });

    it.for(VectorLoaderFixture.provide('http.message.param.parsed-json-param-collection.get'))(
        'get: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) => {
                const { params, key } = input as { params: Record<string, never>; key: string };

                return project(new ParsedJsonParamCollection(params).get(key));
            });
        },
    );
});
