/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HttpMessageInvalidParamException } from '../../../../../../../src/Valkyrja/Http/Message/Throwable/Exception/HttpMessageInvalidParamException.ts';
import { ListParamCollection } from '../../../../../../../src/Valkyrja/Http/Message/Param/Abstract/ListParamCollection.ts';

const ConcreteListParamCollection = class extends ListParamCollection {};

describe('ListParamCollection', () => {
    it.each([
        ['a string', '1'],
        ['an empty list', []],
        ['a list with a number', ['1', 2]],
    ])('rejects %s as the values of a param', (_case, values) => {
        const params = { id: values } as Record<string, string[]>;
        const collection = new ConcreteListParamCollection();
        const error = new HttpMessageInvalidParamException(
            "The values of the param 'id' must be a list of strings that is not empty",
        );

        expect(() => new ConcreteListParamCollection(params)).toThrow(error);
        expect(() => collection.with(params)).toThrow(error);
        expect(() => collection.withAdded(params)).toThrow(error);
    });

    it('keeps its values when a caller changes a list', () => {
        const params = { id: ['1'] };
        const collection = new ConcreteListParamCollection(params);
        const replaced = collection.with(params);

        params.id.push('2');
        collection.getValues('id').push('2');
        collection.getAll()['id']?.push('2');
        collection.getOnly('id')['id']?.push('2');
        collection.getAllExcept('name')['id']?.push('2');

        expect(collection.getValues('id')).toStrictEqual(['1']);
        expect(replaced.getValues('id')).toStrictEqual(['1']);
    });
});
