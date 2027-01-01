/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it, vi } from 'vitest';

import { Response } from '../../../../../../../src/Valkyrja/Http/Message/Response/Response.ts';
import { LogThrowableCaughtMiddleware } from '../../../../../../../src/Valkyrja/Http/Server/Middleware/ThrowableCaught/LogThrowableCaughtMiddleware.ts';

import type { ServerRequestContract } from '../../../../../../../src/Valkyrja/Http/Message/Request/Contract/ServerRequestContract.ts';
import type { ThrowableCaughtHandlerContract } from '../../../../../../../src/Valkyrja/Http/Middleware/Handler/Contract/ThrowableCaughtHandlerContract.ts';
import type { LoggerContract } from '../../../../../../../src/Valkyrja/Log/Logger/Contract/LoggerContract.ts';

const request = { getUri: () => ({ getPath: () => '/users' }) } as unknown as ServerRequestContract;

describe('LogThrowableCaughtMiddleware', () => {
    it('logs the throwable and continues the chain', () => {
        const logger = { throwable: vi.fn() } as unknown as LoggerContract;
        const response = new Response();
        const throwable = new Error('boom');
        const handled = new Response();
        const handler = { throwableCaught: vi.fn(() => handled) };

        const result = new LogThrowableCaughtMiddleware(logger).throwableCaught(
            request,
            response,
            throwable,
            handler as unknown as ThrowableCaughtHandlerContract,
        );

        expect(logger.throwable).toHaveBeenCalledExactlyOnceWith(throwable, 'Http Server Error\nUrl: /users');
        expect(handler.throwableCaught).toHaveBeenCalledExactlyOnceWith(request, response, throwable);
        expect(result).toBe(handled);
    });
});
