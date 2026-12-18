/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it, vi } from 'vitest';

import { StatusCode } from '../../../../../../src/Valkyrja/Http/Message/Enum/StatusCode.ts';
import { Header } from '../../../../../../src/Valkyrja/Http/Message/Header/Header.ts';
import { HeaderCollection } from '../../../../../../src/Valkyrja/Http/Message/Header/Collection/HeaderCollection.ts';
import { Response } from '../../../../../../src/Valkyrja/Http/Message/Response/Response.ts';
import { HttpResponseException } from '../../../../../../src/Valkyrja/Http/Message/Throwable/Exception/HttpResponseException.ts';
import { RequestHandler } from '../../../../../../src/Valkyrja/Http/Server/Handler/RequestHandler.ts';
import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';

import type { ServerRequestContract } from '../../../../../../src/Valkyrja/Http/Message/Request/Contract/ServerRequestContract.ts';
import type { ResponseContract } from '../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';
import type { RequestReceivedHandlerContract } from '../../../../../../src/Valkyrja/Http/Middleware/Handler/Contract/RequestReceivedHandlerContract.ts';
import type { ResponseSentHandlerContract } from '../../../../../../src/Valkyrja/Http/Middleware/Handler/Contract/ResponseSentHandlerContract.ts';
import type { SendingResponseHandlerContract } from '../../../../../../src/Valkyrja/Http/Middleware/Handler/Contract/SendingResponseHandlerContract.ts';
import type { ThrowableCaughtHandlerContract } from '../../../../../../src/Valkyrja/Http/Middleware/Handler/Contract/ThrowableCaughtHandlerContract.ts';
import type { RouterContract } from '../../../../../../src/Valkyrja/Http/Routing/Dispatcher/Contract/RouterContract.ts';

// A request object that the handler treats as a request (it exposes getPath).
const request = { getPath: () => '/' } as unknown as ServerRequestContract;

const passRequestReceived = {
    requestReceived: (req: ServerRequestContract): ServerRequestContract => req,
} as RequestReceivedHandlerContract;

function build(overrides: {
    router?: RouterContract;
    requestReceivedHandler?: RequestReceivedHandlerContract;
    debug?: boolean;
}): { handler: RequestHandler } {
    const handler = new RequestHandler(
        new Container(),
        overrides.router ?? ({ dispatch: () => new Response() } as unknown as RouterContract),
        overrides.requestReceivedHandler ?? passRequestReceived,
        {
            throwableCaught: (_request: ServerRequestContract, response: ResponseContract): ResponseContract =>
                response,
        } as unknown as ThrowableCaughtHandlerContract,
        {
            sendingResponse: (_request: ServerRequestContract, response: ResponseContract): ResponseContract =>
                response,
        } as unknown as SendingResponseHandlerContract,
        { responseSent: vi.fn() } as unknown as ResponseSentHandlerContract,
        overrides.debug ?? false,
    );

    return { handler };
}

describe('RequestHandler', () => {
    it('dispatches the router and returns the response', () => {
        const response = new Response();
        const { handler } = build({ router: { dispatch: () => response } as unknown as RouterContract });

        expect(handler.handle(request)).toBe(response);
    });

    it('returns an early response from request-received middleware', () => {
        const earlyResponse = new Response();
        const dispatch = vi.fn();
        const { handler } = build({
            router: { dispatch } as unknown as RouterContract,
            requestReceivedHandler: { requestReceived: (): ResponseContract => earlyResponse } as never,
        });

        expect(handler.handle(request)).toBe(earlyResponse);
        expect(dispatch).not.toHaveBeenCalled();
    });

    it('builds a 500 response for an unexpected throwable', () => {
        const { handler } = build({
            router: {
                dispatch: () => {
                    throw new Error('boom');
                },
            } as unknown as RouterContract,
        });

        expect(handler.handle(request).getStatusCode()).toBe(StatusCode.INTERNAL_SERVER_ERROR);
    });

    it('wraps a non-Error throwable in an Error', () => {
        const { handler } = build({
            router: {
                dispatch: () => {
                    // Throwing a non-Error is the whole point of this case: it proves the
                    // handler wraps it.
                    // eslint-disable-next-line @typescript-eslint/only-throw-error
                    throw 'a plain string failure';
                },
            } as unknown as RouterContract,
        });

        expect(handler.handle(request).getStatusCode()).toBe(StatusCode.INTERNAL_SERVER_ERROR);
    });

    it('uses the response carried by an HttpResponseException', () => {
        const carried = new Response(undefined, StatusCode.NOT_FOUND);
        const { handler } = build({
            router: {
                dispatch: () => {
                    throw new HttpResponseException(StatusCode.NOT_FOUND, 'nf', null, carried);
                },
            } as unknown as RouterContract,
        });

        expect(handler.handle(request).getStatusCode()).toBe(StatusCode.NOT_FOUND);
    });

    it('builds a default error response for an HttpResponseException without a response', () => {
        const { handler } = build({
            router: {
                dispatch: () => {
                    throw new HttpResponseException(StatusCode.BAD_REQUEST, 'bad');
                },
            } as unknown as RouterContract,
        });

        expect(handler.handle(request).getStatusCode()).toBe(StatusCode.BAD_REQUEST);
    });

    it('rethrows in debug mode', () => {
        const { handler } = build({
            debug: true,
            router: {
                dispatch: () => {
                    throw new Error('boom');
                },
            } as unknown as RouterContract,
        });

        expect(() => handler.handle(request)).toThrow('boom');
    });

    it('runs the sending response stage, then writes and returns the response the stage returns', () => {
        const container = new Container();
        const given = new Response(undefined, StatusCode.OK);
        const staged = new Response(undefined, StatusCode.CREATED, new HeaderCollection(new Header('X-Test', 'value')));
        const sendingResponse = vi.fn((): ResponseContract => staged);
        const handler = new RequestHandler(
            container,
            { dispatch: () => given } as unknown as RouterContract,
            passRequestReceived,
            { throwableCaught: (_r: ServerRequestContract, r: ResponseContract) => r } as never,
            { sendingResponse } as never,
            { responseSent: vi.fn() } as never,
        );
        const nodeResponse = { statusCode: 0, statusMessage: '', setHeader: vi.fn(), end: vi.fn() };

        const sent = handler.send(request, given, nodeResponse as never);

        expect(sendingResponse).toHaveBeenCalledTimes(1);
        expect(sendingResponse).toHaveBeenCalledWith(request, given);
        expect(sent).toBe(staged);
        expect(container.getSingleton(Response.name)).toBe(staged);
        expect(nodeResponse.statusCode).toBe(StatusCode.CREATED);
        expect(nodeResponse.statusMessage).toBe(staged.getReasonPhrase());
        expect(nodeResponse.setHeader).toHaveBeenCalledWith('X-Test', 'value');
        expect(nodeResponse.end).toHaveBeenCalledTimes(1);
    });

    it('runs the full request lifecycle, and terminates with the response that is sent', () => {
        const responseSent = vi.fn();
        const handled = new Response(undefined, StatusCode.OK);
        const staged = new Response(undefined, StatusCode.ACCEPTED);
        const sendingResponse = vi.fn((): ResponseContract => staged);
        const handler = new RequestHandler(
            new Container(),
            { dispatch: () => handled } as unknown as RouterContract,
            passRequestReceived,
            { throwableCaught: (_r: ServerRequestContract, r: ResponseContract) => r } as never,
            { sendingResponse } as never,
            { responseSent } as never,
        );
        const nodeResponse = { statusCode: 0, statusMessage: '', setHeader: vi.fn(), end: vi.fn() };

        handler.run(request, nodeResponse as never);

        expect(sendingResponse).toHaveBeenCalledTimes(1);
        expect(sendingResponse).toHaveBeenCalledWith(request, handled);
        expect(nodeResponse.statusCode).toBe(StatusCode.ACCEPTED);
        expect(nodeResponse.end).toHaveBeenCalledTimes(1);
        expect(responseSent).toHaveBeenCalledTimes(1);
        expect(responseSent).toHaveBeenCalledWith(request, staged);
    });
});
