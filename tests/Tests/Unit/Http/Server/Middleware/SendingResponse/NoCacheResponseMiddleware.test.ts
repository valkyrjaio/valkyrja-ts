/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { HeaderName } from '../../../../../../../src/Valkyrja/Http/Message/Constant/HeaderName.ts';
import { Response } from '../../../../../../../src/Valkyrja/Http/Message/Response/Response.ts';
import { NoCacheResponseMiddleware } from '../../../../../../../src/Valkyrja/Http/Server/Middleware/SendingResponse/NoCacheResponseMiddleware.ts';
import { HeaderCollection } from '../../../../../../../src/Valkyrja/Http/Message/Header/Collection/HeaderCollection.ts';
import { Header } from '../../../../../../../src/Valkyrja/Http/Message/Header/Header.ts';
import { ServerRequest } from '../../../../../../../src/Valkyrja/Http/Message/Request/ServerRequest.ts';
import { SendingResponseHandler } from '../../../../../../../src/Valkyrja/Http/Middleware/Handler/SendingResponseHandler.ts';
import { VectorAssertFixture } from '../../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { ServerRequestContract } from '../../../../../../../src/Valkyrja/Http/Message/Request/Contract/ServerRequestContract.ts';
import type { ResponseContract } from '../../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';
import type { SendingResponseHandlerContract } from '../../../../../../../src/Valkyrja/Http/Middleware/Handler/Contract/SendingResponseHandlerContract.ts';

const request = {} as ServerRequestContract;
const handler = {
    sendingResponse: (_request: ServerRequestContract, response: ResponseContract): ResponseContract => response,
} as SendingResponseHandlerContract;

describe('NoCacheResponseMiddleware', () => {
    it('adds no-cache headers to the response', () => {
        const result = new NoCacheResponseMiddleware().sendingResponse(request, new Response(), handler);

        const headers = result.getHeaders();
        expect(headers.getHeaderLine(HeaderName.EXPIRES)).toBe('Sun, 01 Jan 2014 00:00:00 GMT');
        expect(headers.getHeaderLine(HeaderName.CACHE_CONTROL)).toBe(
            'no-store, no-cache, must-revalidate, post-check=0, pre-check=0',
        );
        expect(headers.getHeaderLine(HeaderName.PRAGMA)).toBe('no-cache');
    });

    it.for(
        VectorLoaderFixture.provide(
            'http.server.middleware.sending-response.no-cache-response-middleware.sending-response',
        ),
    )('sending-response: $id', async (vectorCase, context) => {
        await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
            const { headers } = input as { headers: Record<string, string> };
            const response = new Response().withHeaders(
                new HeaderCollection(...Object.entries(headers).map(([name, value]) => new Header(name, value))),
            );
            const result = new NoCacheResponseMiddleware()
                .sendingResponse(new ServerRequest(), response, new SendingResponseHandler())
                .getHeaders();

            return {
                Expires: result.getHeaderLine(HeaderName.EXPIRES),
                'Cache-Control': result.getHeaderLine(HeaderName.CACHE_CONTROL),
                Pragma: result.getHeaderLine(HeaderName.PRAGMA),
            };
        });
    });
});
