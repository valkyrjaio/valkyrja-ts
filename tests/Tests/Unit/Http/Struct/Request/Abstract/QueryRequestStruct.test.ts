/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { QueryParamCollection } from '../../../../../../../src/Valkyrja/Http/Message/Param/QueryParamCollection.ts';
import { ServerRequest } from '../../../../../../../src/Valkyrja/Http/Message/Request/ServerRequest.ts';
import { QueryRequestStruct } from '../../../../../../../src/Valkyrja/Http/Struct/Request/Abstract/QueryRequestStruct.ts';
import { HttpStructRepeatedFieldException } from '../../../../../../../src/Valkyrja/Http/Struct/Throwable/Exception/HttpStructRepeatedFieldException.ts';
import { StructVectorFixture } from '../../../../../Fixtures/Http/Struct/Vector/StructVectorFixture.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

class TestQueryStruct extends QueryRequestStruct {
    readonly name = 'test';
    readonly value = null;
}

class ListQueryStruct extends TestQueryStruct {
    constructor(
        fields: string[],
        private readonly listFields: string[],
    ) {
        super(fields);
    }

    protected override getListFields(): string[] {
        return this.listFields;
    }
}

const createStruct = (path: string): TestQueryStruct => {
    const fields = StructVectorFixture.getRequestFields(path);
    const listFields = StructVectorFixture.getRequestListFields(path);

    return listFields === undefined ? new TestQueryStruct(fields) : new ListQueryStruct(fields, listFields);
};

const request = new ServerRequest().withQueryParams(new QueryParamCollection({ a: ['1'], b: ['2'], c: ['3'] }));

describe('QueryRequestStruct', () => {
    it('reads only the configured query parameters', () => {
        expect(new TestQueryStruct(['a', 'b']).getDataFromRequest(request)).toStrictEqual({ a: '1', b: '2' });
    });

    it('detects extra query parameters beyond the configured fields', () => {
        expect(new TestQueryStruct(['a']).determineIfRequestContainsExtraData(request)).toBe(true);
        expect(new TestQueryStruct(['a', 'b', 'c']).determineIfRequestContainsExtraData(request)).toBe(false);
    });

    it('gives every value of a list field', () => {
        const request = new ServerRequest().withQueryParams(new QueryParamCollection({ a: ['1', '2'], b: ['3'] }));

        expect(new ListQueryStruct(['a', 'b', 'c'], ['a', 'b', 'c']).getDataFromRequest(request)).toStrictEqual({
            a: ['1', '2'],
            b: ['3'],
        });
    });

    it('refuses a repeated name of a field that takes one value', () => {
        const request = new ServerRequest().withQueryParams(new QueryParamCollection({ a: ['1', '2'], b: ['3'] }));
        const getData = (): unknown => new ListQueryStruct(['a', 'b'], ['b']).getDataFromRequest(request);

        expect(getData).toThrow(HttpStructRepeatedFieldException);
        expect(getData).toThrow('The field a takes one value.');
    });

    it('takes the first value when a struct accepts a repeated name', () => {
        class AcceptingStruct extends TestQueryStruct {
            protected override validateOneValue(): void {}
        }

        const request = new ServerRequest().withQueryParams(new QueryParamCollection({ a: ['1', '2'], b: ['3'] }));

        expect(new AcceptingStruct(['a', 'b']).getDataFromRequest(request)).toStrictEqual({ a: '1', b: '3' });
    });

    it.for(
        VectorLoaderFixture.provide(
            'http.struct.request.query-request-struct.determine-if-request-contains-extra-data',
        ),
    )('determine-if-request-contains-extra-data: $id', async (vectorCase, context) => {
        await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
            const { struct, query } = input as { struct: string; query: Record<string, string[]> };
            const request = new ServerRequest().withQueryParams(new QueryParamCollection(query));

            return createStruct(struct).determineIfRequestContainsExtraData(request);
        });
    });

    it.for(VectorLoaderFixture.provide('http.struct.request.query-request-struct.get-data-from-request'))(
        'get-data-from-request: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { struct, query } = input as { struct: string; query: Record<string, string[]> };
                const request = new ServerRequest().withQueryParams(new QueryParamCollection(query));

                return createStruct(struct).getDataFromRequest(request);
            });
        },
    );
});
