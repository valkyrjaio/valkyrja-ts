/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { StatusCode } from '../../../../../../../src/Valkyrja/Http/Message/Enum/StatusCode.ts';
import { HttpNotFoundResponseException } from '../../../../../../../src/Valkyrja/Http/Message/Throwable/Exception/HttpNotFoundResponseException.ts';
import { HeaderName } from '../../../../../../../src/Valkyrja/Http/Message/Constant/HeaderName.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { ResponseContract } from '../../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';

interface VectorExceptionInput {
    readonly status?: StatusCode;
    readonly message?: string;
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

describe('HttpNotFoundResponseException', () => {
    it('defaults to a 404 status code', () => {
        expect(new HttpNotFoundResponseException().getStatusCode()).toBe(StatusCode.NOT_FOUND);
    });

    it.for(VectorLoaderFixture.provide('http.message.throwable.exception.http-not-found-response-exception.construct'))(
        'construct: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input: unknown) => {
                const args = input as VectorExceptionInput;
                const exception = new HttpNotFoundResponseException(args.status, args.message);

                return {
                    status: exception.getStatusCode(),
                    message: exception.message,
                    response: projectResponse(exception.getResponse()),
                };
            });
        },
    );
});
