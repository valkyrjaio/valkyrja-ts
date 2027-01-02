/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ParsedJsonParamCollection } from '../../../../../../../src/Valkyrja/Http/Message/Param/ParsedJsonParamCollection.ts';
import { QueryParamCollection } from '../../../../../../../src/Valkyrja/Http/Message/Param/QueryParamCollection.ts';
import { JsonServerRequest } from '../../../../../../../src/Valkyrja/Http/Message/Request/JsonServerRequest.ts';
import { JsonRequestStruct } from '../../../../../../../src/Valkyrja/Http/Struct/Request/Abstract/JsonRequestStruct.ts';
import { HttpStructJsonServerRequestExpectedException } from '../../../../../../../src/Valkyrja/Http/Struct/Throwable/Exception/HttpStructJsonServerRequestExpectedException.ts';
import { ServerRequest } from '../../../../../../../src/Valkyrja/Http/Message/Request/ServerRequest.ts';
import { StructVectorFixture } from '../../../../../Fixtures/Http/Struct/Vector/StructVectorFixture.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { ServerRequestContract } from '../../../../../../../src/Valkyrja/Http/Message/Request/Contract/ServerRequestContract.ts';

interface JsonStructInput {
    struct: string;
    parsedJson?: Record<string, unknown>;
    query?: Record<string, string[]>;
}

class TestJsonStruct extends JsonRequestStruct {
    readonly name = 'test';
    readonly value = null;
}

class ListJsonStruct extends TestJsonStruct {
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

const createStruct = (path: string): TestJsonStruct => {
    const fields = StructVectorFixture.getRequestFields(path);
    const listFields = StructVectorFixture.getRequestListFields(path);

    return listFields === undefined ? new TestJsonStruct(fields) : new ListJsonStruct(fields, listFields);
};

const jsonRequest = new JsonServerRequest().withParsedJson(new ParsedJsonParamCollection({ a: 1, b: 2 }));

describe('JsonRequestStruct', () => {
    it('reads only the configured parsed-json parameters', () => {
        expect(new TestJsonStruct(['a']).getDataFromRequest(jsonRequest)).toStrictEqual({ a: 1 });
    });

    it('detects extra parsed-json parameters', () => {
        expect(new TestJsonStruct(['a']).determineIfRequestContainsExtraData(jsonRequest)).toBe(true);
    });

    it('requires a json server request', () => {
        const plainRequest = {} as ServerRequestContract;

        expect(() => new TestJsonStruct(['a']).getDataFromRequest(plainRequest)).toThrow(
            HttpStructJsonServerRequestExpectedException,
        );
    });

    it('requires a json server request to detect extra parameters', () => {
        const plainRequest = {} as ServerRequestContract;

        expect(() => new TestJsonStruct(['a']).determineIfRequestContainsExtraData(plainRequest)).toThrow(
            HttpStructJsonServerRequestExpectedException,
        );
    });

    it('reads the elements of an array for a list field only', () => {
        const request = new JsonServerRequest().withParsedJson(
            ParsedJsonParamCollection.fromArray({ a: [1, 2], b: [3, 4], c: 5 }),
        );
        const data = new ListJsonStruct(['a', 'b', 'c', 'd'], ['a', 'c', 'd']).getDataFromRequest(request);

        // A validation rule checks the type of b, so the struct does not refuse its array
        expect(Object.keys(data)).toStrictEqual(['a', 'b', 'c']);
        expect(data.a).toStrictEqual([1, 2]);
        expect((data.b as ParsedJsonParamCollection).getValues('1')).toStrictEqual([4]);
        expect(data.c).toStrictEqual([5]);
    });

    it.for(
        VectorLoaderFixture.provide('http.struct.request.json-request-struct.determine-if-request-contains-extra-data'),
    )('determine-if-request-contains-extra-data: $id', async (vectorCase, context) => {
        await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
            const { struct, parsedJson, query } = input as JsonStructInput;
            const request =
                parsedJson === undefined
                    ? new ServerRequest().withQueryParams(new QueryParamCollection(query))
                    : new JsonServerRequest().withParsedJson(ParsedJsonParamCollection.fromArray(parsedJson));

            return createStruct(struct).determineIfRequestContainsExtraData(request);
        });
    });

    it.for(VectorLoaderFixture.provide('http.struct.request.json-request-struct.get-data-from-request'))(
        'get-data-from-request: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { struct, parsedJson, query } = input as JsonStructInput;
                const request =
                    parsedJson === undefined
                        ? new ServerRequest().withQueryParams(new QueryParamCollection(query))
                        : new JsonServerRequest().withParsedJson(ParsedJsonParamCollection.fromArray(parsedJson));

                return createStruct(struct).getDataFromRequest(request);
            });
        },
    );
});
