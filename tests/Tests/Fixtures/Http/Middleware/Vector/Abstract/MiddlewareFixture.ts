/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { ServerRequestContract } from '../../../../../../../src/Valkyrja/Http/Message/Request/Contract/ServerRequestContract.ts';
import type { ResponseContract } from '../../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';
import type { RequestReceivedMiddlewareContract } from '../../../../../../../src/Valkyrja/Http/Middleware/Contract/RequestReceivedMiddlewareContract.ts';
import type { RequestReceivedHandlerContract } from '../../../../../../../src/Valkyrja/Http/Middleware/Handler/Contract/RequestReceivedHandlerContract.ts';
import type { ThrowableCaughtMiddlewareContract } from '../../../../../../../src/Valkyrja/Http/Middleware/Contract/ThrowableCaughtMiddlewareContract.ts';
import type { ThrowableCaughtHandlerContract } from '../../../../../../../src/Valkyrja/Http/Middleware/Handler/Contract/ThrowableCaughtHandlerContract.ts';
import type { SendingResponseMiddlewareContract } from '../../../../../../../src/Valkyrja/Http/Middleware/Contract/SendingResponseMiddlewareContract.ts';
import type { SendingResponseHandlerContract } from '../../../../../../../src/Valkyrja/Http/Middleware/Handler/Contract/SendingResponseHandlerContract.ts';
import type { ResponseSentMiddlewareContract } from '../../../../../../../src/Valkyrja/Http/Middleware/Contract/ResponseSentMiddlewareContract.ts';
import type { ResponseSentHandlerContract } from '../../../../../../../src/Valkyrja/Http/Middleware/Handler/Contract/ResponseSentHandlerContract.ts';
import type { RouteMatchedMiddlewareContract } from '../../../../../../../src/Valkyrja/Http/Routing/Middleware/Contract/RouteMatchedMiddlewareContract.ts';
import type { RouteMatchedHandlerContract } from '../../../../../../../src/Valkyrja/Http/Routing/Middleware/Handler/Contract/RouteMatchedHandlerContract.ts';
import type { RouteNotMatchedMiddlewareContract } from '../../../../../../../src/Valkyrja/Http/Routing/Middleware/Contract/RouteNotMatchedMiddlewareContract.ts';
import type { RouteNotMatchedHandlerContract } from '../../../../../../../src/Valkyrja/Http/Routing/Middleware/Handler/Contract/RouteNotMatchedHandlerContract.ts';
import type { RouteDispatchedMiddlewareContract } from '../../../../../../../src/Valkyrja/Http/Routing/Middleware/Contract/RouteDispatchedMiddlewareContract.ts';
import type { RouteDispatchedHandlerContract } from '../../../../../../../src/Valkyrja/Http/Routing/Middleware/Handler/Contract/RouteDispatchedHandlerContract.ts';
import type { RouteContract } from '../../../../../../../src/Valkyrja/Http/Routing/Data/Contract/RouteContract.ts';
import type { MiddlewareRunRecorderFixture } from '../MiddlewareRunRecorderFixture.ts';

/**
 * A middleware of every stage, which records that it ran and goes on to the next one.
 */
export abstract class MiddlewareFixture
    implements
        RequestReceivedMiddlewareContract,
        ThrowableCaughtMiddlewareContract,
        SendingResponseMiddlewareContract,
        ResponseSentMiddlewareContract,
        RouteMatchedMiddlewareContract,
        RouteNotMatchedMiddlewareContract,
        RouteDispatchedMiddlewareContract
{
    constructor(protected recorder: MiddlewareRunRecorderFixture) {}

    requestReceived(
        request: ServerRequestContract,
        handler: RequestReceivedHandlerContract,
    ): ServerRequestContract | ResponseContract {
        this.record();

        return handler.requestReceived(request);
    }

    throwableCaught(
        request: ServerRequestContract,
        response: ResponseContract,
        throwable: Error,
        handler: ThrowableCaughtHandlerContract,
    ): ResponseContract {
        this.record();

        return handler.throwableCaught(request, response, throwable);
    }

    sendingResponse(
        request: ServerRequestContract,
        response: ResponseContract,
        handler: SendingResponseHandlerContract,
    ): ResponseContract {
        this.record();

        return handler.sendingResponse(request, response);
    }

    responseSent(
        request: ServerRequestContract,
        response: ResponseContract,
        handler: ResponseSentHandlerContract,
    ): void {
        this.record();

        handler.responseSent(request, response);
    }

    routeMatched(
        request: ServerRequestContract,
        route: RouteContract,
        handler: RouteMatchedHandlerContract,
    ): RouteContract | ResponseContract {
        this.record();

        return handler.routeMatched(request, route);
    }

    routeNotMatched(
        request: ServerRequestContract,
        response: ResponseContract,
        handler: RouteNotMatchedHandlerContract,
    ): ResponseContract {
        this.record();

        return handler.routeNotMatched(request, response);
    }

    routeDispatched(
        request: ServerRequestContract,
        response: ResponseContract,
        route: RouteContract,
        handler: RouteDispatchedHandlerContract,
    ): ResponseContract {
        this.record();

        return handler.routeDispatched(request, response, route);
    }

    /**
     * Record that the middleware ran.
     */
    protected record(): void {
        this.recorder.ran.push(this.constructor.name);
    }
}
