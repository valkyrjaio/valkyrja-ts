/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { StatusCode } from '../../../../../../../src/Valkyrja/Http/Message/Enum/StatusCode.ts';
import { JsonResponse } from '../../../../../../../src/Valkyrja/Http/Message/Response/JsonResponse.ts';
import { RedirectResponse } from '../../../../../../../src/Valkyrja/Http/Message/Response/RedirectResponse.ts';
import { Response } from '../../../../../../../src/Valkyrja/Http/Message/Response/Response.ts';
import { ResponseFactory } from '../../../../../../../src/Valkyrja/Http/Message/Response/Factory/ResponseFactory.ts';
import { TextResponse } from '../../../../../../../src/Valkyrja/Http/Message/Response/TextResponse.ts';
import { HeaderName } from '../../../../../../../src/Valkyrja/Http/Message/Constant/HeaderName.ts';
import { HeaderCollection } from '../../../../../../../src/Valkyrja/Http/Message/Header/Collection/HeaderCollection.ts';
import { Header } from '../../../../../../../src/Valkyrja/Http/Message/Header/Header.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { HeaderCollectionContract } from '../../../../../../../src/Valkyrja/Http/Message/Header/Collection/Contract/HeaderCollectionContract.ts';
import type { ResponseContract } from '../../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';

interface VectorHeaderInput {
    readonly name: string;
    readonly values: string[];
}

interface VectorResponseInput {
    readonly status?: StatusCode;
    readonly headers?: VectorHeaderInput[];
    readonly content?: string;
    readonly data?: Record<string, unknown>;
    readonly callback?: string;
    readonly uri?: string;
}

type VectorResponseField = 'status' | 'reason' | 'protocol' | 'headers' | 'body' | 'location';

/**
 * Build a header collection from a vector list of headers, or undefined to keep the default.
 */
function vectorHeaders(headers: VectorHeaderInput[] | undefined): HeaderCollection | undefined {
    return headers === undefined
        ? undefined
        : new HeaderCollection(
              ...headers.map((header: VectorHeaderInput): Header => new Header(header.name, ...header.values)),
          );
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

    return Object.fromEntries(fields.map((field: VectorResponseField) => [field, getters[field]()]));
}

describe('ResponseFactory', () => {
    const factory = new ResponseFactory();

    it('creates each response type', () => {
        expect(factory.createResponse('body')).toBeInstanceOf(Response);
        expect(factory.createTextResponse('text')).toBeInstanceOf(TextResponse);
        expect(factory.createJsonResponse({ a: 1 })).toBeInstanceOf(JsonResponse);
        expect(factory.createRedirectResponse('/home')).toBeInstanceOf(RedirectResponse);
    });

    it('creates a jsonp response with a callback', () => {
        const response = factory.createJsonpResponse('cb', { a: 1 });

        expect(response.getBody().getContents()).toBe('/**/cb({"a":1});');
    });

    it('honors a supplied status code', () => {
        expect(factory.createResponse('body', StatusCode.ACCEPTED).getStatusCode()).toBe(StatusCode.ACCEPTED);
    });

    it('redirects to the root path when no uri is supplied', () => {
        expect(factory.createRedirectResponse()).toBeInstanceOf(RedirectResponse);
    });

    it.for(VectorLoaderFixture.provide('http.message.response.factory.response-factory.create-response'))(
        'create-response: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) => {
                const args = input as VectorResponseInput;
                const response = factory.createResponse(args.content, args.status, vectorHeaders(args.headers));

                return projectResponse(response, 'status', 'reason', 'headers', 'body');
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.factory.response-factory.create-text-response'))(
        'create-text-response: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) => {
                const args = input as VectorResponseInput;
                const response = factory.createTextResponse(args.content, args.status, vectorHeaders(args.headers));

                return projectResponse(response, 'status', 'reason', 'headers', 'body');
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.factory.response-factory.create-json-response'))(
        'create-json-response: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) => {
                const args = input as VectorResponseInput;
                const response = factory.createJsonResponse(args.data, args.status, vectorHeaders(args.headers));

                return projectResponse(response, 'status', 'reason', 'headers', 'body');
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.factory.response-factory.create-jsonp-response'))(
        'create-jsonp-response: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) => {
                const args = input as VectorResponseInput;
                const response = factory.createJsonpResponse(
                    args.callback ?? '',
                    args.data,
                    args.status,
                    vectorHeaders(args.headers),
                );

                return projectResponse(response, 'status', 'reason', 'headers', 'body');
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.message.response.factory.response-factory.create-redirect-response'))(
        'create-redirect-response: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) => {
                const args = input as VectorResponseInput;
                const response = factory.createRedirectResponse(args.uri, args.status, vectorHeaders(args.headers));

                return projectResponse(response, 'status', 'reason', 'headers', 'body');
            });
        },
    );
});
