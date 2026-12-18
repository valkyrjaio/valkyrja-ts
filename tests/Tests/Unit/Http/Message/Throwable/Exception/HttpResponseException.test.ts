/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { StatusCode } from '../../../../../../../src/Valkyrja/Http/Message/Enum/StatusCode.ts';
import { HeaderCollection } from '../../../../../../../src/Valkyrja/Http/Message/Header/Collection/HeaderCollection.ts';
import { Response } from '../../../../../../../src/Valkyrja/Http/Message/Response/Response.ts';
import { HttpResponseException } from '../../../../../../../src/Valkyrja/Http/Message/Throwable/Exception/HttpResponseException.ts';
import { HeaderName } from '../../../../../../../src/Valkyrja/Http/Message/Constant/HeaderName.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { ResponseContract } from '../../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';

interface VectorExceptionInput {
    readonly status?: StatusCode;
    readonly message?: string;
    readonly uri?: string;
    readonly response?: { readonly status: StatusCode };
}

/**
 * Build the response the vector input names, or undefined to keep the default.
 */
function vectorResponse(input: VectorExceptionInput): Response | undefined {
    return input.response === undefined ? undefined : new Response(undefined, input.response.status);
}

/**
 * Project the response of an exception to its status and location, or null when it carries none.
 */
function projectResponse(response: ResponseContract | null): Record<string, unknown> | null {
    return response === null
        ? null
        : {
              status: response.getStatusCode(),
              location: response.getHeaders().getHeaderLine(HeaderName.LOCATION),
          };
}

describe('HttpResponseException', () => {
    it('uses the given status code and exposes its headers', () => {
        const headers = new HeaderCollection();
        const exception = new HttpResponseException(StatusCode.BAD_REQUEST, 'bad', headers);

        expect(exception.getStatusCode()).toBe(StatusCode.BAD_REQUEST);
        expect(exception.getHeaders()).toBe(headers);
        expect(exception.getResponse()).toBeNull();
    });

    it('derives the status code from the carried response', () => {
        const exception = new HttpResponseException(null, null, null, new Response(undefined, StatusCode.CREATED));

        expect(exception.getStatusCode()).toBe(StatusCode.CREATED);
        expect(exception.getResponse()?.getStatusCode()).toBe(StatusCode.CREATED);
    });

    it('defaults to a 500 status code', () => {
        expect(new HttpResponseException().getStatusCode()).toBe(StatusCode.INTERNAL_SERVER_ERROR);
    });

    it.for(VectorLoaderFixture.provide('http.message.throwable.exception.http-response-exception.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) => {
                const args = input as VectorExceptionInput;
                const exception = new HttpResponseException(args.status, args.message, undefined, vectorResponse(args));

                return {
                    status: exception.getStatusCode(),
                    message: exception.message,
                    response: projectResponse(exception.getResponse()),
                };
            });
        },
    );
});
