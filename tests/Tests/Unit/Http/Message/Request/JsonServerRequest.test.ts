/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { ContentTypeValue } from '../../../../../../src/Valkyrja/Http/Message/Constant/ContentTypeValue.ts';
import { HeaderName } from '../../../../../../src/Valkyrja/Http/Message/Constant/HeaderName.ts';
import { RequestMethod } from '../../../../../../src/Valkyrja/Http/Message/Enum/RequestMethod.ts';
import { HeaderCollection } from '../../../../../../src/Valkyrja/Http/Message/Header/Collection/HeaderCollection.ts';
import { Header } from '../../../../../../src/Valkyrja/Http/Message/Header/Header.ts';
import { ParsedJsonParamCollection } from '../../../../../../src/Valkyrja/Http/Message/Param/ParsedJsonParamCollection.ts';
import { JsonServerRequest } from '../../../../../../src/Valkyrja/Http/Message/Request/JsonServerRequest.ts';
import { HttpRequestInvalidJsonBodyException } from '../../../../../../src/Valkyrja/Http/Message/Request/Throwable/Exception/HttpRequestInvalidJsonBodyException.ts';
import { Stream } from '../../../../../../src/Valkyrja/Http/Message/Stream/Stream.ts';
import { Uri } from '../../../../../../src/Valkyrja/Http/Message/Uri/Uri.ts';
import { ParsedBodyParamCollection } from '../../../../../../src/Valkyrja/Http/Message/Param/ParsedBodyParamCollection.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

function jsonRequest(body: string, contentType: string = ContentTypeValue.APPLICATION_JSON): JsonServerRequest {
    return new JsonServerRequest(
        new Uri(),
        RequestMethod.POST,
        new Stream(body),
        new HeaderCollection(new Header(HeaderName.CONTENT_TYPE, contentType)),
    );
}

interface VectorHeader {
    readonly name: string;
    readonly values: string[];
}

function vectorHeaderCollection(headers: VectorHeader[]): HeaderCollection {
    return new HeaderCollection(...headers.map((header): Header => new Header(header.name, ...header.values)));
}

interface VectorJsonRequestInput {
    readonly body?: string;
    readonly contentType?: string;
    readonly parsedBody?: Record<string, string[]>;
    readonly parsedJson?: Record<string, unknown>;
    readonly newHeaders?: VectorHeader[];
}

function vectorJsonServerRequest(input: VectorJsonRequestInput): JsonServerRequest {
    return new JsonServerRequest(
        undefined,
        undefined,
        input.body === undefined ? undefined : new Stream(input.body),
        input.contentType === undefined
            ? undefined
            : new HeaderCollection(new Header(HeaderName.CONTENT_TYPE, input.contentType)),
        undefined,
        undefined,
        undefined,
        undefined,
        input.parsedBody === undefined ? undefined : new ParsedBodyParamCollection(input.parsedBody),
    );
}

/**
 * Count the levels that parsed JSON nests, where each object and each array is one level.
 */
function countLevels(value: unknown): number {
    if (!(value instanceof ParsedJsonParamCollection)) {
        return 0;
    }

    return 1 + Math.max(0, ...Object.values(value.getAll()).map(countLevels));
}

describe('JsonServerRequest', () => {
    it('parses a JSON body when the content type is JSON', () => {
        expect(jsonRequest('{"a":1}').getParsedJson().get('a')).toBe(1);
    });

    it.each(['Application/JSON', 'application/json; charset=UTF-8', 'application/json ;charset=UTF-8'])(
        'parses a JSON body for the content type %j',
        (contentType) => {
            expect(jsonRequest('{"a":1}', contentType).getParsedJson().get('a')).toBe(1);
        },
    );

    it.each([
        ['null', 'The JSON body must be an object or an array'],
        ['5', 'The JSON body must be an object or an array'],
        ['"abc"', 'The JSON body must be an object or an array'],
        ['{', 'The body is not valid JSON'],
    ])('rejects the body %s', (body, message) => {
        expect(() => jsonRequest(body)).toThrow(new HttpRequestInvalidJsonBodyException(message));
    });

    it.each([
        ['[', ']'],
        ['{"a":', '}'],
    ])('rejects a body that nests %s more than 512 times', (open, close) => {
        const nest = (levels: number): string => open.repeat(levels) + '1' + close.repeat(levels);

        expect(jsonRequest(nest(512)).getParsedJson().getAll()).not.toStrictEqual({});
        expect(() => jsonRequest(nest(513))).toThrow(
            new HttpRequestInvalidJsonBodyException('The JSON body must not nest more than 512 levels'),
        );
        expect(() => jsonRequest(nest(100_000))).toThrow(HttpRequestInvalidJsonBodyException);
    });

    it('gives a nested collection for an object and for an array', () => {
        const json = jsonRequest('{"user":{"name":"a"},"ids":[1,2]}').getParsedJson();
        const user = json.get('user') as ParsedJsonParamCollection;

        expect(user).toBeInstanceOf(ParsedJsonParamCollection);
        expect(user.get('name')).toBe('a');
        expect(json.getValues('ids')).toStrictEqual([1, 2]);
    });

    it('leaves the parsed JSON empty for an empty body', () => {
        expect(jsonRequest('').getParsedJson().getAll()).toStrictEqual({});
    });

    it.each(['text/plain', 'application/json-patch+json', 'text/plain; type=application/json'])(
        'does not parse a body for the content type %j',
        (contentType) => {
            expect(jsonRequest('{"a":1}', contentType).getParsedJson().getAll()).toStrictEqual({});
        },
    );

    it('defaults to an empty parsed JSON collection', () => {
        expect(new JsonServerRequest().getParsedJson().getAll()).toStrictEqual({});
    });

    it('replaces the parsed JSON immutably', () => {
        const request = new JsonServerRequest().withParsedJson(new ParsedJsonParamCollection({ b: 2 }));

        expect(request.getParsedJson().get('b')).toBe(2);
    });

    it.for(VectorLoaderFixture.provide('http.message.request.json-server-request.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const request = vectorJsonServerRequest(input as VectorJsonRequestInput);

                return {
                    parsedJson: request.getParsedJson().getAll(),
                    parsedBody: request.getParsedBody().getAll(),
                };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.request.json-server-request.with-parsed-json'))(
        'with-parsed-json: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vectorInput = input as VectorJsonRequestInput;
                const request = vectorJsonServerRequest(vectorInput).withParsedJson(
                    new ParsedJsonParamCollection(vectorInput.parsedJson),
                );

                return {
                    parsedJson: request.getParsedJson().getAll(),
                    parsedBody: request.getParsedBody().getAll(),
                };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.request.json-server-request.with-headers'))(
        'with-headers: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const vectorInput = input as VectorJsonRequestInput;
                const request = vectorJsonServerRequest(vectorInput)
                    .withParsedJson(new ParsedJsonParamCollection(vectorInput.parsedJson))
                    .withHeaders(vectorHeaderCollection(vectorInput.newHeaders ?? []));

                return {
                    parsedJson: request.getParsedJson().getAll(),
                };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.request.json-server-request.get-parsed-json'))(
        'get-parsed-json: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                countLevels(vectorJsonServerRequest(input as VectorJsonRequestInput).getParsedJson()),
            );
        },
    );
});
