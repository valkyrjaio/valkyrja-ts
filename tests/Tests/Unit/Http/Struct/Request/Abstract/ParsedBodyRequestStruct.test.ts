/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ParsedBodyParamCollection } from '../../../../../../../src/Valkyrja/Http/Message/Param/ParsedBodyParamCollection.ts';
import { ServerRequest } from '../../../../../../../src/Valkyrja/Http/Message/Request/ServerRequest.ts';
import { ParsedBodyRequestStruct } from '../../../../../../../src/Valkyrja/Http/Struct/Request/Abstract/ParsedBodyRequestStruct.ts';
import { HttpStructRepeatedFieldException } from '../../../../../../../src/Valkyrja/Http/Struct/Throwable/Exception/HttpStructRepeatedFieldException.ts';
import { StructVectorFixture } from '../../../../../Fixtures/Http/Struct/Vector/StructVectorFixture.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

class TestParsedBodyStruct extends ParsedBodyRequestStruct {
    readonly name = 'test';
    readonly value = null;
}

class ListParsedBodyStruct extends TestParsedBodyStruct {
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

const createStruct = (path: string): TestParsedBodyStruct => {
    const fields = StructVectorFixture.getRequestFields(path);
    const listFields = StructVectorFixture.getRequestListFields(path);

    return listFields === undefined ? new TestParsedBodyStruct(fields) : new ListParsedBodyStruct(fields, listFields);
};

const request = new ServerRequest().withParsedBody(new ParsedBodyParamCollection({ a: ['1'], b: ['2'] }));

describe('ParsedBodyRequestStruct', () => {
    it('reads only the configured parsed-body parameters', () => {
        expect(new TestParsedBodyStruct(['a']).getDataFromRequest(request)).toStrictEqual({ a: '1' });
    });

    it('detects extra parsed-body parameters', () => {
        expect(new TestParsedBodyStruct(['a']).determineIfRequestContainsExtraData(request)).toBe(true);
    });

    it('gives every value of a list field', () => {
        const request = new ServerRequest().withParsedBody(new ParsedBodyParamCollection({ a: ['1', '2'], b: ['3'] }));

        expect(new ListParsedBodyStruct(['a', 'b', 'c'], ['a', 'b', 'c']).getDataFromRequest(request)).toStrictEqual({
            a: ['1', '2'],
            b: ['3'],
        });
    });

    it('refuses a repeated name of a field that takes one value', () => {
        const request = new ServerRequest().withParsedBody(new ParsedBodyParamCollection({ a: ['1', '2'], b: ['3'] }));
        const getData = (): unknown => new ListParsedBodyStruct(['a', 'b'], ['b']).getDataFromRequest(request);

        expect(getData).toThrow(HttpStructRepeatedFieldException);
        expect(getData).toThrow('The field a takes one value.');
    });

    it('takes the first value when a struct accepts a repeated name', () => {
        class AcceptingStruct extends TestParsedBodyStruct {
            protected override validateOneValue(): void {}
        }

        const request = new ServerRequest().withParsedBody(new ParsedBodyParamCollection({ a: ['1', '2'], b: ['3'] }));

        expect(new AcceptingStruct(['a', 'b']).getDataFromRequest(request)).toStrictEqual({ a: '1', b: '3' });
    });

    it.for(
        VectorLoaderFixture.provide(
            'http.struct.request.parsed-body-request-struct.determine-if-request-contains-extra-data',
        ),
    )('determine-if-request-contains-extra-data: $id', async (vectorCase, context) => {
        await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
            const { struct, parsedBody } = input as { struct: string; parsedBody: Record<string, string[]> };
            const request = new ServerRequest().withParsedBody(new ParsedBodyParamCollection(parsedBody));

            return createStruct(struct).determineIfRequestContainsExtraData(request);
        });
    });

    it.for(VectorLoaderFixture.provide('http.struct.request.parsed-body-request-struct.get-data-from-request'))(
        'get-data-from-request: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { struct, parsedBody } = input as { struct: string; parsedBody: Record<string, string[]> };
                const request = new ServerRequest().withParsedBody(new ParsedBodyParamCollection(parsedBody));

                return createStruct(struct).getDataFromRequest(request);
            });
        },
    );
});
