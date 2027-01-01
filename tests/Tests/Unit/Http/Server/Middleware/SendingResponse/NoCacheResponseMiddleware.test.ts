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
});
