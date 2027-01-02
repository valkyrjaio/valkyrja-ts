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
import { StructVectorFixture } from '../../../../../Fixtures/Http/Struct/Vector/StructVectorFixture.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

class TestParsedBodyStruct extends ParsedBodyRequestStruct {
    readonly name = 'test';
    readonly value = null;
}

const request = new ServerRequest().withParsedBody(new ParsedBodyParamCollection({ a: ['1', '3'], b: ['2'] }));

describe('ParsedBodyRequestStruct', () => {
    it('reads only the configured parsed-body parameters', () => {
        expect(new TestParsedBodyStruct(['a']).getDataFromRequest(request)).toStrictEqual({ a: '1' });
    });

    it('detects extra parsed-body parameters', () => {
        expect(new TestParsedBodyStruct(['a']).determineIfRequestContainsExtraData(request)).toBe(true);
    });

    it.for(
        VectorLoaderFixture.provide(
            'http.struct.request.parsed-body-request-struct.determine-if-request-contains-extra-data',
        ),
    )('determine-if-request-contains-extra-data: $id', async (vectorCase, context) => {
        await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
            const { struct, parsedBody } = input as { struct: string; parsedBody: Record<string, string[]> };
            const request = new ServerRequest().withParsedBody(new ParsedBodyParamCollection(parsedBody));

            return new TestParsedBodyStruct(
                StructVectorFixture.getRequestFields(struct),
            ).determineIfRequestContainsExtraData(request);
        });
    });

    it.for(VectorLoaderFixture.provide('http.struct.request.parsed-body-request-struct.get-data-from-request'))(
        'get-data-from-request: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { struct, parsedBody } = input as { struct: string; parsedBody: Record<string, string[]> };
                const request = new ServerRequest().withParsedBody(new ParsedBodyParamCollection(parsedBody));

                return new TestParsedBodyStruct(StructVectorFixture.getRequestFields(struct)).getDataFromRequest(
                    request,
                );
            });
        },
    );
});
