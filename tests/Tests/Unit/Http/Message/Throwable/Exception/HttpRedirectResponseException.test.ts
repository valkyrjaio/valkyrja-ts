/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { StatusCode } from '../../../../../../../src/Valkyrja/Http/Message/Enum/StatusCode.ts';
import { HttpRedirectResponseException } from '../../../../../../../src/Valkyrja/Http/Message/Throwable/Exception/HttpRedirectResponseException.ts';
import { Scheme } from '../../../../../../../src/Valkyrja/Http/Message/Uri/Enum/Scheme.ts';
import { Uri } from '../../../../../../../src/Valkyrja/Http/Message/Uri/Uri.ts';
import { HeaderCollection } from '../../../../../../../src/Valkyrja/Http/Message/Header/Collection/HeaderCollection.ts';
import { Header } from '../../../../../../../src/Valkyrja/Http/Message/Header/Header.ts';
import { HeaderName } from '../../../../../../../src/Valkyrja/Http/Message/Constant/HeaderName.ts';
import { Response } from '../../../../../../../src/Valkyrja/Http/Message/Response/Response.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';
import { UriFactory } from '../../../../../../../src/Valkyrja/Http/Message/Uri/Factory/UriFactory.ts';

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

describe('HttpRedirectResponseException', () => {
    it('defaults to a 302 redirect to root', () => {
        const exception = new HttpRedirectResponseException();

        expect(exception.getStatusCode()).toBe(StatusCode.FOUND);
        expect(exception.getUri().getPath()).toBe('/');
        expect(exception.getUri().getUsername()).toBe('');
        expect(exception.getUri().getPassword()).toBe('');
        expect(exception.getResponse()).not.toBeNull();
    });

    it('uses the provided uri', () => {
        const uri = new Uri(Scheme.HTTPS, '', '', 'example.com', 0, '/next');
        const exception = new HttpRedirectResponseException(uri);

        expect(exception.getUri()).toBe(uri);
    });

    it('carries the given headers, also on its response', () => {
        const headers = new HeaderCollection(new Header('Retry-After', '5'));
        const exception = new HttpRedirectResponseException(null, null, headers);

        expect(exception.getHeaders()).toBe(headers);
        expect(exception.getResponse()?.getHeaders().getHeaderLine('Retry-After')).toBe('5');
    });

    it.for(VectorLoaderFixture.provide('http.message.throwable.exception.http-redirect-response-exception.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const args = input as VectorExceptionInput;
                const exception = new HttpRedirectResponseException(
                    args.uri === undefined ? undefined : UriFactory.fromString(args.uri),
                    args.status,
                    undefined,
                    vectorResponse(args),
                );

                return {
                    status: exception.getStatusCode(),
                    message: exception.message,
                    uri: exception.getUri().toString(),
                    response: projectResponse(exception.getResponse()),
                };
            });
        },
    );
});
