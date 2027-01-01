/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HeaderName } from '../../../../../../src/Valkyrja/Http/Message/Constant/HeaderName.ts';
import { StatusCode } from '../../../../../../src/Valkyrja/Http/Message/Enum/StatusCode.ts';
import { JsonResponse } from '../../../../../../src/Valkyrja/Http/Message/Response/JsonResponse.ts';
import { HttpRequestInvalidJsonCallbackException } from '../../../../../../src/Valkyrja/Http/Message/Response/Throwable/Exception/HttpRequestInvalidJsonCallbackException.ts';
import { HeaderCollection } from '../../../../../../src/Valkyrja/Http/Message/Header/Collection/HeaderCollection.ts';
import { Header } from '../../../../../../src/Valkyrja/Http/Message/Header/Header.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { HeaderCollectionContract } from '../../../../../../src/Valkyrja/Http/Message/Header/Collection/Contract/HeaderCollectionContract.ts';
import type { ResponseContract } from '../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';

interface VectorHeaderInput {
    readonly name: string;
    readonly values: string[];
}

interface VectorResponseInput {
    readonly status?: StatusCode;
    readonly headers?: VectorHeaderInput[];
    readonly data?: Record<string, unknown>;
    readonly newData?: Record<string, unknown>;
    readonly callback?: string;
    readonly newStatus?: StatusCode;
}

type VectorResponseField = 'status' | 'reason' | 'protocol' | 'headers' | 'body' | 'location';

/**
 * Build a header collection from a vector list of headers, or undefined to keep the default.
 */
function vectorHeaders(headers: VectorHeaderInput[] | undefined): HeaderCollection | undefined {
    return headers === undefined
        ? undefined
        : new HeaderCollection(...headers.map((header): Header => new Header(header.name, ...header.values)));
}

/**
 * Project a header collection to a map of the lower-case header name to the list of values.
 */
function projectHeaders(headers: HeaderCollectionContract): Record<string, string[]> {
    return Object.fromEntries(
        Object.values(headers.getAll()).map((header) => [
            header.getName().toLowerCase(),
            header.getValues().map(String),
        ]),
    );
}

/**
 * Project a response to the named vector fields.
 */
function projectResponse(response: ResponseContract, ...fields: VectorResponseField[]): Record<string, unknown> {
    const getters: Record<VectorResponseField, () => unknown> = {
        status: () => response.getStatusCode(),
        reason: () => response.getReasonPhrase(),
        protocol: () => response.getProtocolVersion(),
        headers: () => projectHeaders(response.getHeaders()),
        body: () => response.getBody().toString(),
        location: () => response.getHeaders().getHeaderLine(HeaderName.LOCATION),
    };

    return Object.fromEntries(fields.map((field) => [field, getters[field]()]));
}

/**
 * Build a json response from the vector data, then apply the new data and the callback when the input names them.
 */
function vectorJsonResponse(input: VectorResponseInput): JsonResponse {
    let response = new JsonResponse(input.data);

    if (input.newData !== undefined) {
        response = response.withJsonAsBody(input.newData);
    }

    if (input.callback !== undefined) {
        response = response.withCallback(input.callback);
    }

    return response;
}

describe('JsonResponse', () => {
    it('serializes data as a json body', () => {
        const response = new JsonResponse({ a: 1 });

        expect(response.getHeaders().getHeaderLine(HeaderName.CONTENT_TYPE)).toContain('application/json');
        expect(response.getBodyAsJson()).toStrictEqual({ a: 1 });
    });

    it('creates from data statically and through the instance', () => {
        expect(JsonResponse.createFromData({ b: 2 }, StatusCode.CREATED).getStatusCode()).toBe(StatusCode.CREATED);
        expect(new JsonResponse().createFromData({ c: 3 }).getBodyAsJson()).toStrictEqual({ c: 3 });
    });

    it('applies defaults when creating from data with no arguments', () => {
        expect(JsonResponse.createFromData().getStatusCode()).toBe(StatusCode.OK);
        expect(JsonResponse.createFromData().getBodyAsJson()).toStrictEqual({});
        expect(new JsonResponse().createFromData().getBodyAsJson()).toStrictEqual({});
    });

    it('parses content as json in create', () => {
        expect(new JsonResponse().create('{"d":4}').getBodyAsJson()).toStrictEqual({ d: 4 });
        expect(new JsonResponse().create(null).getBodyAsJson()).toStrictEqual({});
    });

    it('replaces the body with new json', () => {
        const response = new JsonResponse({ a: 1 }).withJsonAsBody({ e: 5 });

        expect(response.getBodyAsJson()).toStrictEqual({ e: 5 });
    });

    it('wraps the body in a jsonp callback and unwraps it', () => {
        const response = new JsonResponse({ a: 1 });

        const jsonp = response.withCallback('handleData');
        expect(jsonp.getBody().getContents()).toBe('/**/handleData({"a":1});');

        const reverted = jsonp.withoutCallback();
        expect(reverted.getBody().getContents()).toBe('{"a":1}');
    });

    it('reads the whole body after the body was read before', () => {
        const response = new JsonResponse({ a: 1 });

        expect(response.getBody().getContents()).toBe('{"a":1}');
        expect(response.getBodyAsJson()).toStrictEqual({ a: 1 });
        expect(response.getBodyAsJson()).toStrictEqual({ a: 1 });
        expect(response.withCallback('cb').getBody().toString()).toBe('/**/cb({"a":1});');
    });

    it('removes a callback from replaced data', () => {
        const response = new JsonResponse({ a: 1 });
        const replaced = response.withJsonAsBody({ b: 2 });

        expect(replaced.withCallback('cb').withoutCallback().getBodyAsJson()).toStrictEqual({ b: 2 });
        expect(response.withoutCallback().getBodyAsJson()).toStrictEqual({ a: 1 });
    });

    it('rejects an invalid callback name', () => {
        expect(() => new JsonResponse({ a: 1 }).withCallback('not valid')).toThrow(
            HttpRequestInvalidJsonCallbackException,
        );
    });

    it.for(VectorLoaderFixture.provide('http.message.response.json-response.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const args = input as VectorResponseInput;
                const response = new JsonResponse(args.data, args.status, vectorHeaders(args.headers));

                return projectResponse(response, 'status', 'reason', 'protocol', 'headers', 'body');
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.json-response.create-from-data'))(
        'create-from-data: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const args = input as VectorResponseInput;
                const response = JsonResponse.createFromData(args.data, args.status, vectorHeaders(args.headers));

                return { ...projectResponse(response, 'status', 'headers'), json: response.getBodyAsJson() };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.json-response.get-body-as-json'))(
        'get-body-as-json: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                new JsonResponse((input as VectorResponseInput).data).getBodyAsJson(),
            );
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.json-response.with-callback'))(
        'with-callback: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const args = input as VectorResponseInput;

                return projectResponse(
                    new JsonResponse(args.data).withCallback(args.callback ?? ''),
                    'headers',
                    'body',
                );
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.json-response.with-json-as-body'))(
        'with-json-as-body: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const args = input as VectorResponseInput;
                const response = new JsonResponse(args.data).withJsonAsBody(args.newData ?? {});

                return { ...projectResponse(response, 'body'), json: response.getBodyAsJson() };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.json-response.with-status-code'))(
        'with-status-code: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const args = input as VectorResponseInput;
                const response = vectorJsonResponse(args).withStatusCode(args.newStatus ?? StatusCode.OK);

                return projectResponse(response, 'status', 'headers', 'body');
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.json-response.without-callback'))(
        'without-callback: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) =>
                projectResponse(vectorJsonResponse(input as VectorResponseInput).withoutCallback(), 'headers', 'body'),
            );
        },
    );
});
