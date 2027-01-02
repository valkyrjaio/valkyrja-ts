/*
 * This file is part of the Valkyrja Framework package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { once } from 'node:events';
import { createServer, get, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

import { describe, expect, it, vi } from 'vitest';

import { StatusCode } from '../../../../../../src/Valkyrja/Http/Message/Enum/StatusCode.ts';
import { Header } from '../../../../../../src/Valkyrja/Http/Message/Header/Header.ts';
import { Cookie } from '../../../../../../src/Valkyrja/Http/Message/Header/Value/Cookie.ts';
import { HeaderCollection } from '../../../../../../src/Valkyrja/Http/Message/Header/Collection/HeaderCollection.ts';
import { Response } from '../../../../../../src/Valkyrja/Http/Message/Response/Response.ts';
import { Stream } from '../../../../../../src/Valkyrja/Http/Message/Stream/Stream.ts';
import { HttpResponseException } from '../../../../../../src/Valkyrja/Http/Message/Throwable/Exception/HttpResponseException.ts';
import { HttpRoutingServiceId } from '../../../../../../src/Valkyrja/Http/Routing/Constant/HttpRoutingServiceId.ts';
import { Route } from '../../../../../../src/Valkyrja/Http/Routing/Data/Route.ts';
import { RequestHandler } from '../../../../../../src/Valkyrja/Http/Server/Handler/RequestHandler.ts';
import { HttpMessageServiceId } from '../../../../../../src/Valkyrja/Http/Message/Constant/HttpMessageServiceId.ts';
import { Container } from '../../../../../../src/Valkyrja/Container/Manager/Container.ts';
import { ServerRequest } from '../../../../../../src/Valkyrja/Http/Message/Request/ServerRequest.ts';
import { QueryParamCollection } from '../../../../../../src/Valkyrja/Http/Message/Param/QueryParamCollection.ts';
import { QueryRequestStruct } from '../../../../../../src/Valkyrja/Http/Struct/Request/Abstract/QueryRequestStruct.ts';
import { UriFactory } from '../../../../../../src/Valkyrja/Http/Message/Uri/Factory/UriFactory.ts';
import { RequestReceivedHandler } from '../../../../../../src/Valkyrja/Http/Middleware/Handler/RequestReceivedHandler.ts';
import { ResponseSentHandler } from '../../../../../../src/Valkyrja/Http/Middleware/Handler/ResponseSentHandler.ts';
import { SendingResponseHandler } from '../../../../../../src/Valkyrja/Http/Middleware/Handler/SendingResponseHandler.ts';
import { ThrowableCaughtHandler } from '../../../../../../src/Valkyrja/Http/Middleware/Handler/ThrowableCaughtHandler.ts';
import { ResponseFactory } from '../../../../../../src/Valkyrja/Http/Message/Response/Factory/ResponseFactory.ts';
import { RouteCollection } from '../../../../../../src/Valkyrja/Http/Routing/Collection/RouteCollection.ts';
import { Router } from '../../../../../../src/Valkyrja/Http/Routing/Dispatcher/Router.ts';
import { Matcher } from '../../../../../../src/Valkyrja/Http/Routing/Matcher/Matcher.ts';
import { RouteDispatchedHandler } from '../../../../../../src/Valkyrja/Http/Routing/Middleware/Handler/RouteDispatchedHandler.ts';
import { RouteMatchedHandler } from '../../../../../../src/Valkyrja/Http/Routing/Middleware/Handler/RouteMatchedHandler.ts';
import { RouteNotMatchedHandler } from '../../../../../../src/Valkyrja/Http/Routing/Middleware/Handler/RouteNotMatchedHandler.ts';
import { RouteHandlerExceptionFixture } from '../../../../Fixtures/Http/Server/Vector/RouteHandlerExceptionFixture.ts';
import { StageRequestMiddlewareFixture } from '../../../../Fixtures/Http/Server/Vector/StageRequestMiddlewareFixture.ts';
import { VectorAssertFixture } from '../../../../Fixtures/Vector/VectorAssertFixture.ts';
import { VectorLoaderFixture } from '../../../../Fixtures/Vector/VectorLoaderFixture.ts';

import type { Mock } from 'vitest';

import type { HeaderContract } from '../../../../../../src/Valkyrja/Http/Message/Header/Contract/HeaderContract.ts';
import type { ServerRequestContract } from '../../../../../../src/Valkyrja/Http/Message/Request/Contract/ServerRequestContract.ts';
import type { ResponseContract } from '../../../../../../src/Valkyrja/Http/Message/Response/Contract/ResponseContract.ts';
import type { RequestReceivedHandlerContract } from '../../../../../../src/Valkyrja/Http/Middleware/Handler/Contract/RequestReceivedHandlerContract.ts';
import type { ResponseSentHandlerContract } from '../../../../../../src/Valkyrja/Http/Middleware/Handler/Contract/ResponseSentHandlerContract.ts';
import type { SendingResponseHandlerContract } from '../../../../../../src/Valkyrja/Http/Middleware/Handler/Contract/SendingResponseHandlerContract.ts';
import type { ThrowableCaughtHandlerContract } from '../../../../../../src/Valkyrja/Http/Middleware/Handler/Contract/ThrowableCaughtHandlerContract.ts';
import type { RouterContract } from '../../../../../../src/Valkyrja/Http/Routing/Dispatcher/Contract/RouterContract.ts';

const vectorRouteHandlers = {
    ok: () => new Response(),
    throws: () => {
        throw new RouteHandlerExceptionFixture();
    },
    'throws-http-418': () => {
        throw new HttpResponseException(StatusCode.IM_A_TEAPOT);
    },
};

// A request object that the handler treats as a request (it exposes getPath).
const request = { getPath: () => '/' } as unknown as ServerRequestContract;

const passRequestReceived = {
    requestReceived: (req: ServerRequestContract): ServerRequestContract => req,
} as RequestReceivedHandlerContract;

function build(overrides: {
    router?: RouterContract;
    requestReceivedHandler?: RequestReceivedHandlerContract;
    throwableCaughtHandler?: ThrowableCaughtHandlerContract;
    container?: Container;
    debug?: boolean;
}): { handler: RequestHandler } {
    const handler = new RequestHandler(
        overrides.container ?? new Container(),
        overrides.router ?? ({ dispatch: () => new Response() } as unknown as RouterContract),
        overrides.requestReceivedHandler ?? passRequestReceived,
        overrides.throwableCaughtHandler ??
            ({
                throwableCaught: (_request: ServerRequestContract, response: ResponseContract): ResponseContract =>
                    response,
            } as unknown as ThrowableCaughtHandlerContract),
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

        const response = handler.handle(request);

        expect(response.getStatusCode()).toBe(StatusCode.INTERNAL_SERVER_ERROR);
        expect(response.getBody().getContents()).toBe('Unknown Server Error Occurred');
    });

    it('answers a repeated field of a request struct with a 400', () => {
        class IdStruct extends QueryRequestStruct {
            readonly name = 'id';
            readonly value = null;
        }

        // The route has no request struct, so only the struct itself can refuse the request
        const { handler } = build({
            router: {
                dispatch: (received: ServerRequestContract) => {
                    new IdStruct(['id']).getDataFromRequest(received);

                    return new Response();
                },
            } as unknown as RouterContract,
        });
        const repeated = new ServerRequest().withQueryParams(new QueryParamCollection({ id: ['1', '2'] }));

        expect(handler.handle(repeated).getStatusCode()).toBe(StatusCode.BAD_REQUEST);
    });

    it('keeps the error response when a throwable-caught middleware throws', () => {
        const container = new Container();
        const throwableCaught = vi.fn(() => {
            throw new Error('the recovery itself failed');
        });
        const { handler } = build({
            container,
            router: {
                dispatch: () => {
                    throw new HttpResponseException(StatusCode.NOT_FOUND, 'nf', null, new Response());
                },
            } as unknown as RouterContract,
            throwableCaughtHandler: { throwableCaught } as unknown as ThrowableCaughtHandlerContract,
        });

        const response = handler.handle(request);

        expect(response.getStatusCode()).toBe(StatusCode.NOT_FOUND);
        expect(container.getSingleton(Response.name)).toBe(response);
        expect(throwableCaught).toHaveBeenCalledTimes(1);
    });

    it('registers the request before the request-received middleware runs', () => {
        const container = new Container();
        const resolved: unknown[] = [];
        const { handler } = build({
            container,
            requestReceivedHandler: {
                requestReceived: (req: ServerRequestContract): ServerRequestContract => {
                    resolved.push(container.getSingleton(HttpMessageServiceId.ServerRequestContract));

                    return req;
                },
            } as RequestReceivedHandlerContract,
        });

        handler.handle(request);

        expect(resolved).toStrictEqual([request]);
    });

    it('sends the whole body when a stage read it already', () => {
        const response = new Response(new Stream('the whole body'));
        response.getBody().getContents();
        const { handler } = build({ router: { dispatch: () => response } as unknown as RouterContract });
        const nodeResponse = { statusCode: 0, statusMessage: '', setHeader: vi.fn(), end: vi.fn() };

        handler.run(request, nodeResponse as never);

        expect(nodeResponse.end).toHaveBeenCalledWith(new TextEncoder().encode('the whole body'));
    });

    it('gives the default router its own container', () => {
        class DefaultRouterHandler extends RequestHandler {
            dispatchRoute(route: Route): ResponseContract {
                return this.router.dispatchRoute(request, route);
            }
        }

        const container = new Container();
        const routeHandler = vi.fn((): ResponseContract => new Response());
        const route = new Route('/', 'name', routeHandler);

        new DefaultRouterHandler(container).dispatchRoute(route);

        expect(routeHandler).toHaveBeenCalledWith(container, route);
        expect(container.getSingleton(HttpRoutingServiceId.RouteContract)).toBe(route);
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
        const exception = new HttpResponseException(StatusCode.BAD_REQUEST, 'bad');
        const { handler } = build({
            router: {
                dispatch: () => {
                    throw exception;
                },
            } as unknown as RouterContract,
        });

        const response = handler.handle(request);

        expect(response.getStatusCode()).toBe(StatusCode.BAD_REQUEST);
        expect(response.getBody().getContents()).toBe(`Unknown Server Error Occurred - ${exception.getTraceCode()}`);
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

    it('writes the response to a node response when sending', () => {
        const { handler } = build({});
        const response = new Response(undefined, StatusCode.OK, new HeaderCollection(new Header('X-Test', 'value')));
        const nodeResponse = { statusCode: 0, statusMessage: '', setHeader: vi.fn(), end: vi.fn() };

        handler.send(response, nodeResponse as never);

        expect(nodeResponse.statusCode).toBe(StatusCode.OK);
        expect(nodeResponse.setHeader).toHaveBeenCalledWith('X-Test', 'value');
        expect(nodeResponse.end).toHaveBeenCalledTimes(1);
    });

    it('sends every byte of a body that is not text', async () => {
        const { handler } = build({});
        const bytes = Uint8Array.of(0x89, 0x50, 0xff, 0x00, 0x0a);
        const body = new Stream();
        body.writeBytes(bytes);
        const server = createServer((_request, nodeResponse) => {
            handler.send(new Response(body), nodeResponse);
        });
        await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

        try {
            const response = await fetch(`http://127.0.0.1:${String((server.address() as AddressInfo).port)}/`);

            expect(new Uint8Array(await response.arrayBuffer())).toStrictEqual(bytes);
        } finally {
            server.close();
        }
    });

    it('sends each cookie on a line of its own', async () => {
        const { handler } = build({});
        const response = new Response(
            undefined,
            StatusCode.OK,
            new HeaderCollection(
                new Header('Cache-Control', 'no-cache', 'no-store'),
                new Header('SET-COOKIE', '', 'c=3'),
            ),
        )
            .withCookie(new Cookie('a', '1'))
            .withCookie(new Cookie('b', '2'));
        const server = createServer((_request, nodeResponse) => {
            handler.send(response, nodeResponse);
        });
        await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

        try {
            const request = get({ host: '127.0.0.1', port: (server.address() as AddressInfo).port, agent: false });
            const [sent] = (await once(request, 'response')) as [IncomingMessage];
            sent.resume();

            expect(sent.headersDistinct['set-cookie']).toStrictEqual([
                'c=3',
                'a=1; path=/; httponly; samesite=lax',
                'b=2; path=/; httponly; samesite=lax',
            ]);
            expect(sent.headersDistinct['cache-control']).toStrictEqual(['no-cache, no-store']);
        } finally {
            server.close();
        }
    });

    it('lets a subclass replace each step that sends the headers', () => {
        const sent: string[] = [];
        class StepHandler extends RequestHandler {
            protected override sendHeader(header: HeaderContract): void {
                sent.push(`${header.getName()}: ${this.getHeaderLines(header).join(' | ')}`);
            }

            protected override getHeaderLines(header: HeaderContract): string[] {
                return [...super.getHeaderLines(header), 'extra'];
            }
        }
        const headers = new HeaderCollection(new Header('X-Test', 'a'), new Header('Set-Cookie', 'a=1', 'b=2'));

        new StepHandler().send(new Response(undefined, StatusCode.OK, headers), {
            end: vi.fn(),
        } as unknown as ServerResponse);

        expect(sent).toStrictEqual(['X-Test: a | extra', 'Set-Cookie: a=1 | b=2 | extra']);
    });

    it('runs the full request lifecycle', () => {
        const responseSent = vi.fn();
        const response = new Response();
        const handler = new RequestHandler(
            new Container(),
            { dispatch: () => response } as unknown as RouterContract,
            passRequestReceived,
            { throwableCaught: (_r: ServerRequestContract, r: ResponseContract) => r } as never,
            { sendingResponse: (_r: ServerRequestContract, r: ResponseContract) => r } as never,
            { responseSent } as never,
        );
        const nodeResponse = { statusCode: 0, statusMessage: '', setHeader: vi.fn(), end: vi.fn() };

        handler.run(request, nodeResponse as never);

        expect(nodeResponse.end).toHaveBeenCalledTimes(1);
        expect(responseSent).toHaveBeenCalledTimes(1);
    });

    describe('the request that the later stages get', () => {
        const replaced = { getPath: () => '/replaced' } as unknown as ServerRequestContract;
        const nodeResponse = { setHeader: vi.fn(), end: vi.fn() } as unknown as ServerResponse;

        function stages(
            requestReceived: () => ServerRequestContract | ResponseContract,
            dispatch: () => ResponseContract,
        ): {
            handler: RequestHandler;
            throwableCaught: Mock;
            sendingResponse: Mock;
            responseSent: Mock;
        } {
            const passResponse = (_request: ServerRequestContract, response: ResponseContract): ResponseContract =>
                response;
            const throwableCaught = vi.fn(passResponse);
            const sendingResponse = vi.fn(passResponse);
            const responseSent = vi.fn();
            const handler = new RequestHandler(
                new Container(),
                { dispatch } as unknown as RouterContract,
                { requestReceived } as unknown as RequestReceivedHandlerContract,
                { throwableCaught } as unknown as ThrowableCaughtHandlerContract,
                { sendingResponse } as unknown as SendingResponseHandlerContract,
                { responseSent } as unknown as ResponseSentHandlerContract,
            );

            return { handler, throwableCaught, sendingResponse, responseSent };
        }

        it('is the one that was dispatched', () => {
            const { handler, sendingResponse, responseSent } = stages(
                () => replaced,
                () => new Response(),
            );

            handler.run(request, nodeResponse);

            expect(sendingResponse.mock.calls[0]?.[0]).toBe(replaced);
            expect(responseSent.mock.calls[0]?.[0]).toBe(replaced);
        });

        it('is the one that was dispatched after a throwable', () => {
            const { handler, throwableCaught, sendingResponse, responseSent } = stages(
                () => replaced,
                () => {
                    throw new Error('boom');
                },
            );

            handler.run(request, nodeResponse);

            expect(throwableCaught.mock.calls[0]?.[0]).toBe(replaced);
            expect(sendingResponse.mock.calls[0]?.[0]).toBe(replaced);
            expect(responseSent.mock.calls[0]?.[0]).toBe(replaced);
        });

        it('is the one that arrived when nothing was dispatched', () => {
            const { handler, sendingResponse, responseSent } = stages(
                () => new Response(),
                () => new Response(),
            );

            handler.run(request, nodeResponse);

            expect(sendingResponse.mock.calls[0]?.[0]).toBe(request);
            expect(responseSent.mock.calls[0]?.[0]).toBe(request);
        });

        it('is the given one when terminate runs without handle', () => {
            const { handler, responseSent } = stages(
                () => replaced,
                () => new Response(),
            );

            handler.terminate(request, new Response());

            expect(responseSent.mock.calls[0]?.[0]).toBe(request);
        });
    });

    it.for(VectorLoaderFixture.provide('http.server.handler.request-handler.handle'))(
        'handle: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { handler, path, debug } = input as { handler: string; path: string; debug?: boolean };
                const container = new Container();
                const collection = new RouteCollection();

                collection.add(
                    new Route('/', 'route', VectorAssertFixture.getNamedValue(vectorRouteHandlers, handler)),
                );

                const requestHandler = new RequestHandler(
                    container,
                    new Router(container, new Matcher(collection, container)),
                    undefined,
                    undefined,
                    undefined,
                    undefined,
                    debug,
                );

                return {
                    status: requestHandler.handle(new ServerRequest(UriFactory.fromString(path))).getStatusCode(),
                };
            });
        },
    );

    it.for(VectorLoaderFixture.provide('http.server.handler.request-handler.run'))(
        'run: $id',
        async (vectorCase, context) => {
            await VectorAssertFixture.assertVector(vectorCase, context, (input) => {
                const { arrival, route } = input as { arrival: string; route: string };
                const middleware = new StageRequestMiddlewareFixture(arrival);
                const middlewareClass = StageRequestMiddlewareFixture as new (
                    ...args: unknown[]
                ) => StageRequestMiddlewareFixture;
                const container = new Container();
                const collection = new RouteCollection();
                const throwableCaughtHandler = new ThrowableCaughtHandler(container, middlewareClass);
                const sendingResponseHandler = new SendingResponseHandler(container, middlewareClass);
                const responseSentHandler = new ResponseSentHandler(container, middlewareClass);

                container.setSingleton(StageRequestMiddlewareFixture.name, middleware);

                if (route !== 'missing') {
                    const handlers = { answers: vectorRouteHandlers.ok, throws: vectorRouteHandlers.throws };

                    collection.add(new Route('/', 'route', VectorAssertFixture.getNamedValue(handlers, route)));
                }

                new RequestHandler(
                    container,
                    new Router(
                        container,
                        new Matcher(collection, container),
                        new ResponseFactory(),
                        throwableCaughtHandler,
                        new RouteMatchedHandler(container, middlewareClass),
                        new RouteNotMatchedHandler(container, middlewareClass),
                        new RouteDispatchedHandler(container, middlewareClass),
                        sendingResponseHandler,
                        responseSentHandler,
                    ),
                    new RequestReceivedHandler(container, middlewareClass),
                    throwableCaughtHandler,
                    sendingResponseHandler,
                    responseSentHandler,
                ).run(new ServerRequest(UriFactory.fromString('/')), {
                    setHeader: vi.fn(),
                    end: vi.fn(),
                } as unknown as ServerResponse);

                return middleware.stages;
            });
        },
    );
});
