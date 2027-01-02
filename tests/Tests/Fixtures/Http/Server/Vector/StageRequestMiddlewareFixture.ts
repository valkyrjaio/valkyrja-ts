/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { VectorDefectException } from '@valkyrjaio/ci-forseti/Throwable/Exception/VectorDefectException.ts';

import { Header } from '../../../../../../src/Valkyrja/Http/Message/Header/Header.ts';
import { Response } from '../../../../../../src/Valkyrja/Http/Message/Response/Response.ts';

import type { ServerRequestContract } from '../../../../../../src/Valkyrja/Http/Message/Request/Contract/ServerRequestContract.ts';
import type { ResponseContract } from '../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';
import type { RequestReceivedMiddlewareContract } from '../../../../../../src/Valkyrja/Http/Middleware/Contract/RequestReceivedMiddlewareContract.ts';
import type { RequestReceivedHandlerContract } from '../../../../../../src/Valkyrja/Http/Middleware/Handler/Contract/RequestReceivedHandlerContract.ts';
import type { ThrowableCaughtMiddlewareContract } from '../../../../../../src/Valkyrja/Http/Middleware/Contract/ThrowableCaughtMiddlewareContract.ts';
import type { ThrowableCaughtHandlerContract } from '../../../../../../src/Valkyrja/Http/Middleware/Handler/Contract/ThrowableCaughtHandlerContract.ts';
import type { SendingResponseMiddlewareContract } from '../../../../../../src/Valkyrja/Http/Middleware/Contract/SendingResponseMiddlewareContract.ts';
import type { SendingResponseHandlerContract } from '../../../../../../src/Valkyrja/Http/Middleware/Handler/Contract/SendingResponseHandlerContract.ts';
import type { ResponseSentMiddlewareContract } from '../../../../../../src/Valkyrja/Http/Middleware/Contract/ResponseSentMiddlewareContract.ts';
import type { ResponseSentHandlerContract } from '../../../../../../src/Valkyrja/Http/Middleware/Handler/Contract/ResponseSentHandlerContract.ts';
import type { RouteMatchedMiddlewareContract } from '../../../../../../src/Valkyrja/Http/Routing/Middleware/Contract/RouteMatchedMiddlewareContract.ts';
import type { RouteMatchedHandlerContract } from '../../../../../../src/Valkyrja/Http/Routing/Middleware/Handler/Contract/RouteMatchedHandlerContract.ts';
import type { RouteNotMatchedMiddlewareContract } from '../../../../../../src/Valkyrja/Http/Routing/Middleware/Contract/RouteNotMatchedMiddlewareContract.ts';
import type { RouteNotMatchedHandlerContract } from '../../../../../../src/Valkyrja/Http/Routing/Middleware/Handler/Contract/RouteNotMatchedHandlerContract.ts';
import type { RouteDispatchedMiddlewareContract } from '../../../../../../src/Valkyrja/Http/Routing/Middleware/Contract/RouteDispatchedMiddlewareContract.ts';
import type { RouteDispatchedHandlerContract } from '../../../../../../src/Valkyrja/Http/Routing/Middleware/Handler/Contract/RouteDispatchedHandlerContract.ts';
import type { RouteContract } from '../../../../../../src/Valkyrja/Http/Routing/Data/Contract/RouteContract.ts';

/**
 * A middleware of every stage, which records whether a later stage receives the request that arrived.
 */
export class StageRequestMiddlewareFixture
    implements
        RequestReceivedMiddlewareContract,
        ThrowableCaughtMiddlewareContract,
        SendingResponseMiddlewareContract,
        ResponseSentMiddlewareContract,
        RouteMatchedMiddlewareContract,
        RouteNotMatchedMiddlewareContract,
        RouteDispatchedMiddlewareContract
{
    /**
     * The request of each stage that ran, `arrived` or `replaced`, by the name of the stage.
     */
    readonly stages: Record<string, string> = {};

    constructor(protected arrival: string) {}

    requestReceived(
        request: ServerRequestContract,
        handler: RequestReceivedHandlerContract,
    ): ServerRequestContract | ResponseContract {
        switch (this.arrival) {
            case 'passes':
                return handler.requestReceived(request);
            case 'replaces':
                return request.withHeaders(request.getHeaders().withHeader(new Header('x-replaced', 'yes')));
            case 'answers':
                return new Response();
            case 'throws':
                throw new Error('The first stage failed');
            default:
                throw new VectorDefectException(`No arrival has the name \`${this.arrival}\``);
        }
    }

    throwableCaught(
        request: ServerRequestContract,
        response: ResponseContract,
        throwable: Error,
        handler: ThrowableCaughtHandlerContract,
    ): ResponseContract {
        this.record('ThrowableCaught', request);

        return handler.throwableCaught(request, response, throwable);
    }

    sendingResponse(
        request: ServerRequestContract,
        response: ResponseContract,
        handler: SendingResponseHandlerContract,
    ): ResponseContract {
        this.record('SendingResponse', request);

        return handler.sendingResponse(request, response);
    }

    responseSent(
        request: ServerRequestContract,
        response: ResponseContract,
        handler: ResponseSentHandlerContract,
    ): void {
        this.record('ResponseSent', request);

        handler.responseSent(request, response);
    }

    routeMatched(
        request: ServerRequestContract,
        route: RouteContract,
        handler: RouteMatchedHandlerContract,
    ): RouteContract | ResponseContract {
        this.record('RouteMatched', request);

        return handler.routeMatched(request, route);
    }

    routeNotMatched(
        request: ServerRequestContract,
        response: ResponseContract,
        handler: RouteNotMatchedHandlerContract,
    ): ResponseContract {
        this.record('RouteNotMatched', request);

        return handler.routeNotMatched(request, response);
    }

    routeDispatched(
        request: ServerRequestContract,
        response: ResponseContract,
        route: RouteContract,
        handler: RouteDispatchedHandlerContract,
    ): ResponseContract {
        this.record('RouteDispatched', request);

        return handler.routeDispatched(request, response, route);
    }

    /**
     * Record which request a stage receives. A port can copy the request, so the header tells the two apart.
     */
    protected record(stage: string, request: ServerRequestContract): void {
        this.stages[stage] = request.getHeaders().has('x-replaced') ? 'replaced' : 'arrived';
    }
}
