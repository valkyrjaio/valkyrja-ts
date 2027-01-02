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
import { StructVectorFixture } from '../../../../../Fixtures/Http/Struct/Vector/StructVectorFixture.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

class TestQueryStruct extends QueryRequestStruct {
    readonly name = 'test';
    readonly value = null;
}

const request = new ServerRequest().withQueryParams(new QueryParamCollection({ a: ['1', '3'], b: ['2'], c: ['3'] }));

describe('QueryRequestStruct', () => {
    it('reads only the configured query parameters', () => {
        expect(new TestQueryStruct(['a', 'b']).getDataFromRequest(request)).toStrictEqual({ a: '1', b: '2' });
    });

    it('detects extra query parameters beyond the configured fields', () => {
        expect(new TestQueryStruct(['a']).determineIfRequestContainsExtraData(request)).toBe(true);
        expect(new TestQueryStruct(['a', 'b', 'c']).determineIfRequestContainsExtraData(request)).toBe(false);
    });

    it.for(
        VectorLoaderFixture.provide(
            'http.struct.request.query-request-struct.determine-if-request-contains-extra-data',
        ),
    )('determine-if-request-contains-extra-data: $id', async (vectorCase, context) => {
        await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
            const { struct, query } = input as { struct: string; query: Record<string, string[]> };
            const request = new ServerRequest().withQueryParams(new QueryParamCollection(query));

            return new TestQueryStruct(
                StructVectorFixture.getRequestFields(struct),
            ).determineIfRequestContainsExtraData(request);
        });
    });

    it.for(VectorLoaderFixture.provide('http.struct.request.query-request-struct.get-data-from-request'))(
        'get-data-from-request: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { struct, query } = input as { struct: string; query: Record<string, string[]> };
                const request = new ServerRequest().withQueryParams(new QueryParamCollection(query));

                return new TestQueryStruct(StructVectorFixture.getRequestFields(struct)).getDataFromRequest(request);
            });
        },
    );
});
